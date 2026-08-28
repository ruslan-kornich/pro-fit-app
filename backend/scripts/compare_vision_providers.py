"""Run the same food photos through several providers and compare the results.

Usage (from /backend, with the venv active):
    python -m scripts.compare_vision_providers photos/ --providers gemini openai
    python -m scripts.compare_vision_providers photo.jpg --runs 3 --output results.json

Each photo is analysed with the detailed prompt, the one the app uses for the
ingredient breakdown. Results are printed as a table and optionally stored as
JSON so runs can be diffed later.
"""

import argparse
import asyncio
import json
import mimetypes
import statistics
import time
from pathlib import Path

from app.config.settings import settings
from app.services.ai.base import AIProviderError
from app.services.ai_service import ai_service

IMAGE_SUFFIXES = {".jpg", ".jpeg", ".png", ".webp", ".heic"}


def collect_images(paths: list[Path]) -> list[Path]:
    images = []
    for path in paths:
        if path.is_dir():
            images.extend(sorted(item for item in path.rglob("*") if item.suffix.lower() in IMAGE_SUFFIXES))
        elif path.suffix.lower() in IMAGE_SUFFIXES:
            images.append(path)
    return images


def model_for(provider_name: str) -> str:
    if provider_name == "gemini":
        return f"{settings.GEMINI_VISION_MODEL} (media_resolution={settings.GEMINI_MEDIA_RESOLUTION})"
    return settings.OPENAI_VISION_MODEL


async def analyze_once(image: Path, provider_name: str, language: str) -> dict:
    image_data = image.read_bytes()
    mime_type = mimetypes.guess_type(image.name)[0] or "image/jpeg"

    started_at = time.perf_counter()
    try:
        # provider_name bypasses the fallback chain so each provider is measured alone.
        analysis = await ai_service.get_provider(provider_name).analyze_food_photo_detailed(
            image_data=image_data,
            mime_type=mime_type,
            language=language,
        )
    except AIProviderError as error:
        return {"provider": provider_name, "image": image.name, "error": str(error)}

    return {
        "provider": provider_name,
        "model": model_for(provider_name),
        "image": image.name,
        "seconds": round(time.perf_counter() - started_at, 2),
        "dish_name": analysis.dish_name,
        "total_calories": analysis.total_calories,
        "total_grams": round(analysis.total_grams, 1),
        "total_protein": round(analysis.total_protein, 1),
        "total_fat": round(analysis.total_fat, 1),
        "total_carbs": round(analysis.total_carbs, 1),
        "items": [f"{item.name} ({item.grams}g, {item.calories} kcal)" for item in analysis.items],
        "confidence": analysis.confidence,
    }


def print_results(results: list[dict]) -> None:
    for image_name in dict.fromkeys(result["image"] for result in results):
        print(f"\n=== {image_name} ===")
        for result in (item for item in results if item["image"] == image_name):
            if "error" in result:
                print(f"  {result['provider']:<8} FAILED: {result['error']}")
                continue
            print(
                f"  {result['provider']:<8} {result['seconds']:>5.2f}s  "
                f"{result['total_calories']:>5} kcal  {result['total_grams']:>6.1f} g  "
                f"P{result['total_protein']:.0f}/F{result['total_fat']:.0f}/C{result['total_carbs']:.0f}  "
                f"conf={result['confidence']}  {result['dish_name']}"
            )
            for item in result["items"]:
                print(f"           - {item}")


def print_summary(results: list[dict]) -> None:
    print("\n=== Summary ===")
    for provider_name in dict.fromkeys(result["provider"] for result in results):
        provider_results = [item for item in results if item["provider"] == provider_name]
        successes = [item for item in provider_results if "error" not in item]
        if not successes:
            print(f"  {provider_name:<8} all {len(provider_results)} calls failed")
            continue
        print(
            f"  {provider_name:<8} ok={len(successes)}/{len(provider_results)}  "
            f"median={statistics.median(item['seconds'] for item in successes):.2f}s  "
            f"mean_calories={statistics.mean(item['total_calories'] for item in successes):.0f}  "
            f"mean_items={statistics.mean(len(item['items']) for item in successes):.1f}"
        )


async def main() -> None:
    parser = argparse.ArgumentParser(description="Compare food photo analysis across AI providers")
    parser.add_argument("paths", nargs="+", type=Path, help="Image files or directories with images")
    parser.add_argument("--providers", nargs="+", default=["gemini", "openai"])
    parser.add_argument("--runs", type=int, default=1, help="Repeat each photo to see result stability")
    parser.add_argument("--language", default="uk")
    parser.add_argument("--output", type=Path, help="Write the raw results to this JSON file")
    arguments = parser.parse_args()

    images = collect_images(arguments.paths)
    if not images:
        parser.error("No images found in the given paths")

    results = []
    for image in images:
        for run_index in range(arguments.runs):
            for provider_name in arguments.providers:
                result = await analyze_once(image, provider_name, arguments.language)
                result["run"] = run_index + 1
                results.append(result)

    print_results(results)
    print_summary(results)

    if arguments.output:
        arguments.output.write_text(json.dumps(results, ensure_ascii=False, indent=2))
        print(f"\nSaved raw results to {arguments.output}")


if __name__ == "__main__":
    asyncio.run(main())
