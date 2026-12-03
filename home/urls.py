from django.urls import path

from . import views

app_name = "home"

urlpatterns = [
    path("", views.index, name="index"),
    path("join/", views.signup, name="signup"),
    path("login/", views.login_view, name="login"),
    path("logout/", views.logout_view, name="logout"),
    path("pending/", views.pending, name="pending"),
    path("member/", views.dashboard, name="dashboard"),
    path("member/services/", views.services, name="services"),
    path("member/services/offer/", views.offer_create, name="offer_create"),
    path("member/requests/", views.requests, name="requests"),
    path("member/requests/new/", views.request_create, name="request_create"),
    path("member/requests/<int:pk>/close/", views.request_close, name="request_close"),
    path("manage/", views.admin_dashboard, name="admin_dashboard"),
    path("manage/members/<int:pk>/approve/", views.approve_member, name="approve_member"),
]
