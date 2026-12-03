# Neighborly

A Django class project for **Neighborly — Cooperative Gig Services Platform for Household & Community Services**. The site has a responsive dark landing page, member registration, administrator approval, a member dashboard, service offers, and service requests. The example request and offer on the landing page are illustrative, not live data.

## Run locally

Python 3.10 or newer is recommended.

```powershell
cd outputs/neighborly
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

Open <http://127.0.0.1:8000/>. If PowerShell blocks activation, use `.\.venv\Scripts\python.exe` in place of `python` in the commands after creating the environment. The superuser is your administrator account; do not share its password with members.

## Try the approval flow

1. Register a member at `/join/`. The new account can log in but is sent to `/pending/`.
2. Log out, then log in with the superuser account. The admin review page is `/manage/`.
3. Approve the waiting member with the **Approve** button. The same profile can also be reviewed in Django admin at `/admin/`.
4. Log in as the member. The dashboard at `/member/` now opens. Create an offer or request, then browse the corresponding board.

See [PROJECT_GUIDE.md](PROJECT_GUIDE.md) for a short explanation suitable for a class presentation.

## Verify

```powershell
python manage.py check
python manage.py test
```

## Structure

- `neighborly/`: project settings and root URL configuration
- `home/models.py`: member profile, service offer, and service request tables
- `home/forms.py`: validated signup and service forms
- `home/views.py` and `home/urls.py`: page logic and URL routes
- `home/access.py`: checks that protect member and admin pages
- `home/admin.py`: model management in Django admin
- `templates/home/`: landing page and account/member/admin templates
- `static/home/`: responsive CSS and mobile navigation JavaScript

This class project has no messaging or automatic matching. Members can publish offers and requests and close their own requests. Before public deployment, configure production settings, a real secret key, allowed hosts, and static file serving.
