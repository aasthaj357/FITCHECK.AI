UPDATE wardrobe_items
SET category = 'tops'
WHERE LOWER(TRIM(category)) IN ('kurta', 'kurtas', 'kurti', 'kurtis');
