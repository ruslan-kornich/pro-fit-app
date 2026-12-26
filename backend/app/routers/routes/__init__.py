from app.routers.routes.auth import router as auth_router
from app.routers.routes.food import router as food_router
from app.routers.routes.onboarding import router as onboarding_router
from app.routers.routes.statistics import router as statistics_router
from app.routers.routes.users import router as users_router
from app.routers.routes.weight import router as weight_router
from app.routers.routes.workout_plans import router as workout_plans_router
from app.routers.routes.workouts import router as workouts_router

__all__ = [
    "auth_router",
    "users_router",
    "food_router",
    "onboarding_router",
    "weight_router",
    "statistics_router",
    "workout_plans_router",
    "workouts_router",
]
