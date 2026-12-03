"""ASGI config for Neighborly."""
import os

from django.core.asgi import get_asgi_application

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "neighborly.settings")
application = get_asgi_application()
