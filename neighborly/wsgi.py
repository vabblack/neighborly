"""WSGI config for Neighborly."""
import os

from django.core.wsgi import get_wsgi_application

from neighborly.bootstrap import bootstrap_vercel_sqlite

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "neighborly.settings")
application = get_wsgi_application()
app = application
bootstrap_vercel_sqlite()
