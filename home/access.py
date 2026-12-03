"""Small view decorators for the two account roles."""
from functools import wraps

from django.core.exceptions import PermissionDenied
from django.shortcuts import redirect


def member_required(view_func):
    @wraps(view_func)
    def wrapped(request, *args, **kwargs):
        if not request.user.is_authenticated:
            return redirect("home:login")
        if request.user.is_staff:
            raise PermissionDenied("The member area is for approved members.")
        profile = getattr(request.user, "member_profile", None)
        if not profile or not profile.is_approved:
            return redirect("home:pending")
        return view_func(request, *args, **kwargs)

    return wrapped


def staff_required(view_func):
    @wraps(view_func)
    def wrapped(request, *args, **kwargs):
        if not request.user.is_authenticated:
            return redirect("home:login")
        if not request.user.is_staff:
            raise PermissionDenied("Only administrators can review members.")
        return view_func(request, *args, **kwargs)

    return wrapped
