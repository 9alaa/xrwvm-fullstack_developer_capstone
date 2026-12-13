import json
import os
from urllib.parse import quote

import requests
from django.http import JsonResponse
from django.views.decorators.csrf import ensure_csrf_cookie, csrf_protect
from django.views.decorators.http import require_POST
from .models import CarModel
from sentiment import analyzer

BASE = os.getenv('backend_url', 'http://127.0.0.1:3030').rstrip('/')


def fetch(path):
    response = requests.get(BASE + path, timeout=6)
    response.raise_for_status()
    return response.json()


def label(text):
    url = os.getenv('sentiment_analyzer_url')
    if url:
        try:
            return requests.get(url.rstrip('/')+'/analyze/'+quote(text, safe=''), timeout=3).json()['sentiment']
        except (requests.RequestException, ValueError, KeyError):
            pass
    score = analyzer.polarity_scores(text)['compound']
    return 'positive' if score >= .05 else 'negative' if score <= -.05 else 'neutral'


@ensure_csrf_cookie
def dealers(request, state=None):
    try:
        items = fetch('/fetchDealers' + ('/' + quote(state, safe='') if state else ''))
        return JsonResponse({'dealers': items, 'userName': request.user.get_username()})
    except requests.RequestException:
        return JsonResponse({'error': 'Dealer service unavailable.'}, status=503)


def detail(request, dealer_id):
    try:
        items = fetch(f'/fetchDealer/{dealer_id}')
        if not items:
            return JsonResponse({'error': 'Unknown dealer.'}, status=404)
        reviews = fetch(f'/fetchReviews/dealer/{dealer_id}')
        for review in reviews:
            review['sentiment'] = label(review['review'])
        return JsonResponse({'dealer': items[0], 'reviews': reviews[::-1]})
    except requests.RequestException:
        return JsonResponse({'error': 'Dealer service unavailable.'}, status=503)


@require_POST
@csrf_protect
def post_review(request, dealer_id):
    from datetime import date
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Please sign in.'}, status=401)
    try:
        data = json.loads(request.body)
        car = CarModel.objects.get(pk=int(data['car']))
        day = date.fromisoformat(data['date'])
        text = data['review'].strip()
        if day > date.today() or not 1 <= len(text) <= 1500:
            raise ValueError()
        if not fetch(f'/fetchDealer/{dealer_id}'):
            raise ValueError()
        payload = dict(name=request.user.username, dealership=dealer_id, review=text,
                       purchase=True, purchase_date=day.isoformat(), car_make=car.car_make.name,
                       car_model=car.name, car_year=car.year)
        result = requests.post(BASE+'/insert_review', json=payload, timeout=6)
        result.raise_for_status()
        return JsonResponse(result.json(), status=201)
    except requests.RequestException:
        return JsonResponse({'error': 'Unable to save review.'}, status=503)
    except (ValueError, KeyError, TypeError, AttributeError, CarModel.DoesNotExist):
        return JsonResponse({'error': 'Check the review, date and car.'}, status=400)
