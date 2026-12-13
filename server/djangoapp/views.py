# Uncomment the required imports before adding the code

# from django.shortcuts import render
# from django.http import HttpResponseRedirect, HttpResponse
# from django.contrib.auth.models import User
# from django.shortcuts import get_object_or_404, render, redirect
# from django.contrib.auth import logout
# from django.contrib import messages
# from datetime import datetime

from django.http import JsonResponse
from django.contrib.auth import login, authenticate, logout
from django.views.decorators.http import require_POST
import logging
import json
from django.views.decorators.csrf import csrf_exempt
# from .populate import initiate


# Get an instance of a logger
logger = logging.getLogger(__name__)


# Create your views here.

# Create a `login_request` view to handle sign in request
@require_POST
def login_user(request):
    # Get username and password from request.POST dictionary
    data = json.loads(request.body)
    username = data['userName']
    password = data['password']
    # Try to check if provide credential can be authenticated
    user = authenticate(username=username, password=password)
    data = {"userName": username}
    if user is not None:
        # If user is valid, call login method to login current user
        login(request, user)
        data = {"userName": username, "status": "Authenticated"}
    return JsonResponse(data)

# Create a `logout_request` view to handle sign out request
@require_POST
def logout_request(request):
    logout(request)
    return JsonResponse({"userName": "", "status": "Logged out"})
# ...

# Create a `registration` view to handle sign up request
# @csrf_exempt
# def registration(request):
# ...

# # Update the `get_dealerships` view to render the index page with
# a list of dealerships
# def get_dealerships(request):
# ...

# Create a `get_dealer_reviews` view to render the reviews of a dealer
# def get_dealer_reviews(request,dealer_id):
# ...

# Create a `get_dealer_details` view to render the dealer details
# def get_dealer_details(request, dealer_id):
# ...

# Create a `add_review` view to submit a review
# def add_review(request):
# ...



@require_POST
def registration(request):
    from django.contrib.auth.models import User
    from django.db import IntegrityError
    from django.core.exceptions import ValidationError
    try:
        data = json.loads(request.body)
        user = User(username=data["userName"].strip(), email=data["email"].strip(),
                    first_name=data["firstName"].strip(), last_name=data["lastName"].strip())
        if not all([user.first_name, user.last_name, user.email]) or len(data["password"]) < 8:
            raise ValueError()
        user.set_password(data["password"])
        user.full_clean()
        user.save()
    except (ValueError, KeyError, TypeError, AttributeError, IntegrityError, ValidationError):
        return JsonResponse({"error": "Check your details or choose another username."}, status=400)
    login(request, user)
    return JsonResponse({"userName": user.username, "status": "Authenticated"})


def get_cars(request):
    from .models import CarMake, CarModel
    models = CarModel.objects.select_related("car_make").order_by("id")
    return JsonResponse({"CarMakes": list(CarMake.objects.values("id", "name")),
                         "CarModels": [{"id": m.pk, "CarMake": m.car_make.name,
                                        "CarModel": m.name, "type": m.type, "year": m.year}
                                       for m in models]})
