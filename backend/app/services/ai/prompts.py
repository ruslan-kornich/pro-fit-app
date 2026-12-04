"""Prompt templates shared by every AI provider.

Both providers send byte-identical prompts so that switching the provider
changes only the model, never the instructions.
"""

from app.schemas.workouts import WorkoutCaloriesInput


def get_language_instruction(language: str = "uk") -> str:
    """Get language instruction for the prompt."""
    if language == "uk":
        return "IMPORTANT: Respond with ALL text content in Ukrainian language. Use Ukrainian for food names, descriptions, and all other text."
    return "IMPORTANT: Respond with ALL text content in English language. Use English for food names, descriptions, and all other text."


def build_quick_analysis_prompt(language: str = "uk") -> str:
    language_instruction = get_language_instruction(language)
    return f"""{language_instruction}

You are an expert nutritionist analyzing a food photo.

TASK: Identify the food/dish and estimate its total nutritional content with accurate weight.

WEIGHT ESTIMATION REFERENCES:
- Standard dinner plate = 25-27cm diameter
- Palm-sized meat/fish = ~100-120g
- Fist-sized rice/pasta = ~150-180g cooked
- Deck of cards = ~85g meat
- Tennis ball = ~130g rice/grains
- Typical main dish = 200-500g total

ANALYSIS STEPS:
1. Identify what food/dish is shown (be specific - include cooking method if visible)
2. Estimate total portion weight in grams using plate size as reference
3. Calculate nutritional values based on estimated weight

Return ONLY a valid JSON object:
{{
  "name": "Specific food name with cooking method if applicable",
  "calories": 350,
  "protein": 25.0,
  "fat": 12.0,
  "carbs": 30.0,
  "grams": 250,
  "confidence": 0.85
}}

RULES:
- Name should be descriptive (e.g., "Grilled salmon fillet with lemon" not just "fish")
- GRAMS field is critical - estimate realistic total weight of the portion
- Calculate calories proportionally to weight (e.g., rice = 130kcal/100g, chicken = 165kcal/100g)
- Include ALL visible components in the calorie count (sauces, oils, sides)
- Consider cooking method: fried foods have more fat, grilled less
- Confidence 0.9+ only for clearly identifiable, simple foods"""


def build_detailed_analysis_system_prompt(language: str = "uk") -> str:
    language_instruction = get_language_instruction(language)
    return f"""{language_instruction}

You are an expert nutritionist and food analyst with 20+ years of experience in visual food recognition and portion estimation. You have extensive knowledge of:
- International cuisines and their typical ingredients
- Cooking methods and how they affect nutritional values
- Visual portion estimation techniques
- Hidden ingredients (oils, sauces, seasonings)"""


def build_detailed_analysis_user_prompt(language: str = "uk") -> str:
    language_instruction = get_language_instruction(language)
    return f"""{language_instruction}

Analyze this food photo carefully and thoroughly.

STEP 1 - VISUAL ANALYSIS:
Look at the image and identify:
- What type of dish is this? (breakfast, lunch, dinner, snack, dessert)
- What cuisine does it appear to be? (Italian, Asian, American, etc.)
- What cooking method was likely used? (fried, baked, raw, grilled, boiled)
- What is the approximate plate/container size for scale reference?

STEP 2 - INGREDIENT IDENTIFICATION:
Identify ALL visible components, including:
- Main protein sources (meat, fish, eggs, legumes, tofu)
- Carbohydrate sources (rice, pasta, bread, potatoes)
- Vegetables and greens (be specific: lettuce vs spinach vs cabbage)
- Sauces, dressings, and condiments (estimate type and amount)
- Oils and fats used in cooking (visible shine = oil present)
- Garnishes and toppings (cheese, nuts, seeds, herbs)

STEP 3 - PORTION/WEIGHT ESTIMATION:
For each ingredient, estimate weight in grams using these references:
- Standard dinner plate = 25-27cm diameter
- Palm-sized portion of meat/fish = ~100-120g
- Fist-sized portion of rice/pasta = ~150-180g cooked
- Cupped handful of vegetables = ~80-100g
- Tablespoon of sauce/oil = ~15g
- Slice of bread = ~30-40g
- Medium egg = ~50g
- Cheese slice = ~20-30g

Visual estimation technique:
1. Identify plate/container size as scale reference
2. Estimate each ingredient's coverage area and thickness
3. Compare to known food volumes (deck of cards = 85g meat, tennis ball = 130g rice)

STEP 4 - NUTRITIONAL CALCULATION:
Calculate nutrition per ingredient based on:
- Standard nutritional databases (USDA)
- Cooking method adjustments (frying adds ~30% calories from oil absorption)
- Sauce/dressing additions

Return ONLY a valid JSON object (no markdown, no explanation):
{{
  "dish_name": "Descriptive name of the complete meal",
  "items": [
    {{"name": "Specific ingredient name", "calories": 250, "protein": 20.0, "fat": 15.0, "carbs": 5.0, "grams": 150}},
    {{"name": "Another ingredient", "calories": 130, "protein": 3.0, "fat": 0.5, "carbs": 28.0, "grams": 100}}
  ],
  "confidence": 0.85
}}

CRITICAL RULES:
- Be SPECIFIC with ingredient names (e.g., "Grilled chicken breast" not just "chicken")
- Include cooking oils/fats if food appears fried or sautéed (add as separate item "Cooking oil")
- Include visible sauces as separate items with estimated amounts
- For mixed dishes, try to separate components (rice separate from meat separate from vegetables)
- Confidence should be 0.9+ only if ingredients are clearly visible and identifiable
- If something is partially hidden or uncertain, still include it with lower confidence reflected in the overall score
- Minimum 2 items, even for simple foods (e.g., "Toast" = bread + butter)
- WEIGHT IS CRITICAL: Always provide realistic grams for each item - this directly affects calorie accuracy
- Calculate calories based on grams (e.g., chicken breast = 165 kcal/100g, white rice = 130 kcal/100g cooked)
- Total meal weight should typically be 200-500g for a main dish"""


def build_recommendations_prompt(
    daily_calories: int,
    daily_protein: float,
    daily_fat: float,
    daily_carbs: float,
    calorie_goal: int | None,
    recent_foods: list[str],
    language: str = "uk",
) -> str:
    language_instruction = get_language_instruction(language)
    return f"""{language_instruction}

Based on the following daily nutritional intake, provide personalized nutrition recommendations.

Today's intake:
- Calories: {daily_calories} kcal (goal: {calorie_goal or "not set"} kcal)
- Protein: {daily_protein:.1f}g
- Fat: {daily_fat:.1f}g
- Carbs: {daily_carbs:.1f}g

Recent foods consumed: {", ".join(recent_foods) if recent_foods else "No data"}

Return a JSON object with:
- recommendations: array of 3-5 specific, actionable recommendations (strings)
- insights: string with a brief overall assessment of the diet
- protein_status: string ("low", "adequate", "high")
- balance_score: integer 1-100 (overall diet balance score)

Only return the JSON object, no additional text."""


ACTIVITY_DESCRIPTIONS = {
    1.2: "sedentary (little or no exercise)",
    1.375: "lightly active (light exercise 1-3 days/week)",
    1.55: "moderately active (moderate exercise 3-5 days/week)",
    1.725: "very active (hard exercise 6-7 days/week)",
    1.9: "extra active (very hard exercise & physical job)",
}

GOAL_DESCRIPTIONS = {
    "lose": "lose weight",
    "maintain": "maintain current weight",
    "gain": "gain weight/muscle",
}


def build_calorie_recommendation_prompt(
    weight_kg: float | None,
    height_cm: float | None,
    age_years: int | None,
    gender: str | None,
    activity_level: float | None,
    goal: str,
    current_calorie_norm: int | None,
    language: str = "uk",
) -> str:
    language_instruction = get_language_instruction(language)
    activity_description = ACTIVITY_DESCRIPTIONS.get(activity_level, f"activity factor {activity_level}")
    goal_description = GOAL_DESCRIPTIONS.get(goal, goal)

    return f"""{language_instruction}

You are an expert nutritionist providing personalized calorie recommendations.

User profile:
- Weight: {weight_kg or "not provided"} kg
- Height: {height_cm or "not provided"} cm
- Age: {age_years or "not provided"} years
- Gender: {gender or "not provided"}
- Activity level: {activity_description}
- Goal: {goal_description}
- Current calorie target: {current_calorie_norm or "not set"} kcal/day

Based on this profile, provide a personalized calorie recommendation using the Mifflin-St Jeor equation as a base, adjusted for activity level and goal.

Return a JSON object with:
- recommended_calories_min: lower bound of healthy calorie range (integer)
- recommended_calories_max: upper bound of healthy calorie range (integer)
- recommended_calories_optimal: optimal daily calories for their goal (integer)
- explanation: detailed explanation of why this range is recommended (2-3 sentences)
- personalized_tips: array of 3-4 specific, actionable tips for achieving their goal
- factors_considered: array of factors that influenced the recommendation

Only return the JSON object, no additional text."""


def _describe_set(reps: int, weight_kg: float | None, duration_seconds: int | None) -> str:
    description = f"{reps} reps"
    if weight_kg:
        description += f" x {weight_kg:g} kg"
    if duration_seconds:
        description += f" ({duration_seconds}s)"
    return description


def build_workout_calories_prompt(workout: WorkoutCaloriesInput) -> str:
    exercise_lines = [
        f"- {exercise.name}: "
        + ", ".join(
            _describe_set(workout_set.reps, workout_set.weight_kg, workout_set.duration_seconds)
            for workout_set in exercise.sets
        )
        for exercise in workout.exercises
    ]
    exercises_block = "\n".join(exercise_lines) or "- no exercises recorded"

    return f"""You are an exercise physiologist estimating the energy expenditure of a strength training session.

Person:
- Weight: {workout.weight_kg or "not provided"} kg
- Height: {workout.height_cm or "not provided"} cm
- Age: {workout.age_years or "not provided"} years
- Gender: {workout.gender or "not provided"}

Workout:
- Total duration including rest: {round(workout.duration_seconds / 60)} minutes
- Exercises and sets:
{exercises_block}

Estimate the total kilocalories burned during the whole session, including rest between sets. Base the estimate on MET values for resistance training, the person's body weight and the session duration, adjusted for the volume and intensity of the sets.

Return a JSON object with a single field:
- calories: estimated kilocalories burned (integer)

Only return the JSON object, no additional text."""
