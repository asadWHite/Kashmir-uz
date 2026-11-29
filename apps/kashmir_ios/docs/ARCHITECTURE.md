# ARCHITECTURE

Riverpod owns preferences and scoped catalog requests. GoRouter coordinates native pages. The composition root supplies the Catalog interface backed by Dio and SharedPreferences. Public responses are cached by origin, resource and locale for up to 14 days, with at most 64 entries of 240,000 characters. Writes are never retried. HTTP 404 invalidates the matching detail cache. iOS staff access opens the website.
