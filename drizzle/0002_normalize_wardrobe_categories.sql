UPDATE wardrobe_items
SET category = CASE
  WHEN LOWER(TRIM(category)) IN ('top', 'tops', 'shirt', 'shirts', 't-shirt', 't-shirts', 'tee', 'tees', 'blouse', 'blouses', 'sweater', 'sweaters') THEN 'tops'
  WHEN LOWER(TRIM(category)) IN ('bottom', 'bottoms', 'jeans', 'trouser', 'trousers', 'pants', 'skirt', 'skirts', 'shorts', 'leggings') THEN 'bottoms'
  WHEN LOWER(TRIM(category)) IN ('dress', 'dresses', 'dress & one-pieces', 'dresses & one-pieces', 'dresses-one-pieces', 'gown', 'gowns', 'jumpsuit', 'jumpsuits', 'one-piece') THEN 'dresses-one-pieces'
  WHEN LOWER(TRIM(category)) = 'ethnic' AND LOWER(name) LIKE '%kurta%' THEN 'tops'
  WHEN LOWER(TRIM(category)) IN ('ethnic', 'ethnic wear', 'ethnic-wear', 'saree', 'sarees', 'sari', 'saris', 'lehenga', 'lehengas', 'salwar', 'salwar suit', 'anarkali', 'anarkalis', 'dupatta', 'dupattas') THEN 'ethnic-wear'
  WHEN LOWER(TRIM(category)) IN ('layer', 'layers', 'jacket', 'jackets', 'blazer', 'blazers', 'coat', 'coats', 'cardigan', 'cardigans') THEN 'layers'
  WHEN LOWER(TRIM(category)) IN ('footwear', 'shoe', 'shoes', 'sneaker', 'sneakers', 'heel', 'heels', 'flat', 'flats', 'boot', 'boots', 'sandal', 'sandals') THEN 'footwear'
  WHEN LOWER(TRIM(category)) IN ('accessory', 'accessories', 'jewellery', 'jewelry', 'watch', 'watches', 'belt', 'belts', 'scarf', 'scarves', 'sunglasses', 'hair accessory', 'hair accessories') THEN 'accessories'
  WHEN LOWER(TRIM(category)) IN ('bag', 'bags', 'handbag', 'handbags', 'tote', 'totes', 'backpack', 'backpacks', 'clutch', 'clutches', 'sling bag', 'sling bags') THEN 'bags'
  ELSE category
END
WHERE LOWER(TRIM(category)) IN (
  'top', 'tops', 'shirt', 'shirts', 't-shirt', 't-shirts', 'tee', 'tees', 'blouse', 'blouses', 'sweater', 'sweaters',
  'bottom', 'bottoms', 'jeans', 'trouser', 'trousers', 'pants', 'skirt', 'skirts', 'shorts', 'leggings',
  'dress', 'dresses', 'dress & one-pieces', 'dresses & one-pieces', 'dresses-one-pieces', 'gown', 'gowns', 'jumpsuit', 'jumpsuits', 'one-piece',
  'ethnic', 'ethnic wear', 'ethnic-wear', 'saree', 'sarees', 'sari', 'saris', 'lehenga', 'lehengas', 'salwar', 'salwar suit', 'anarkali', 'anarkalis', 'dupatta', 'dupattas',
  'layer', 'layers', 'jacket', 'jackets', 'blazer', 'blazers', 'coat', 'coats', 'cardigan', 'cardigans',
  'footwear', 'shoe', 'shoes', 'sneaker', 'sneakers', 'heel', 'heels', 'flat', 'flats', 'boot', 'boots', 'sandal', 'sandals',
  'accessory', 'accessories', 'jewellery', 'jewelry', 'watch', 'watches', 'belt', 'belts', 'scarf', 'scarves', 'sunglasses', 'hair accessory', 'hair accessories',
  'bag', 'bags', 'handbag', 'handbags', 'tote', 'totes', 'backpack', 'backpacks', 'clutch', 'clutches', 'sling bag', 'sling bags'
);

--> statement-breakpoint
UPDATE wardrobe_items AS item
INNER JOIN users AS account ON account.id = item.userId
SET item.category = 'tops'
WHERE account.email = 'demo@fitcheck.ai'
  AND item.id = 'demo-kurta';
--> statement-breakpoint
UPDATE wardrobe_items
SET imageUrl = CONCAT('/api/wardrobe-image?key=', REPLACE(imageKey, '/', '%2F'))
WHERE imageKey IS NOT NULL
  AND (imageUrl LIKE '/manus-storage/fitcheck/%' OR imageUrl LIKE '/api/wardrobe-image?key=%');
