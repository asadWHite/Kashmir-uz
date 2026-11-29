# API CONTRACT

GET /api/mobile/v1/{resource}?locale=ru|uz|en returns {version:1,locale,items}. Resources are curtains, curtains/{slug}, interiors, interiors/{slug}, blinds, gallery, faq, statistics and settings. 404 means absent or hidden. A 503 preserves the offline copy. The existing POST /api/contact accepts name, optional phone and message, with success confirmed by ok:true.
