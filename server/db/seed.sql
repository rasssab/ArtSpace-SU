INSERT INTO galleries(owner_id,title,description,category,theme,published)
SELECT u.id,v.title,v.description,v.category,v.theme,true
FROM (VALUES
('aliya@demo.local','The shape of silence','A dialogue between warm earth, quiet geometry and the spaces in between. Three original digital pieces explore stillness.','Abstract','Ivory'),
('daniyar@demo.local','Beyond the horizon','An imagined landscape of endless ridges, coastlines and light at the edge of the night.','Landscape','Charcoal'),
('rasul@demo.local','Form & feeling','A personal study of shape, color and repetition. Enter this gallery and see how each composition changes with distance.','Minimalism','Terracotta')
) AS v(email,title,description,category,theme) JOIN users u ON u.email=v.email;
INSERT INTO artworks(gallery_id,title,artist,description,image_url)
SELECT g.id,v.title,v.artist,v.description,'/assets/'||v.file||'.jpg'
FROM (VALUES
('The shape of silence','Dune Echo','ArtSpace Studio','Layered curves recall quiet dunes and the warm evening sun.','dune-echo'),
('The shape of silence','Blue Pavilion','ArtSpace Studio','A blue architectural form creates a space for light and shadow.','blue-pavilion'),
('The shape of silence','Botanical Signal','ArtSpace Studio','Graphic stems emerge from a dark, textured field.','botanical-signal'),
('Beyond the horizon','Nocturne','ArtSpace Studio','The moon rises above an imagined mountain lake.','nocturne'),
('Beyond the horizon','Olive Ridge','ArtSpace Studio','Layered mountain silhouettes soften in the evening air.','olive-ridge'),
('Beyond the horizon','Still Life','ArtSpace Studio','Earth tones and a simple arrangement of natural forms.','still-life'),
('Form & feeling','Soft Geometry','ArtSpace Studio','Overlapping blocks, curves and a restrained palette.','soft-geometry'),
('Form & feeling','Red Contours','ArtSpace Studio','A rhythmic study of irregular topographic lines.','red-contours'),
('Form & feeling','Orbital','ArtSpace Studio','Interwoven orbits frame a quiet central sphere.','orbital')
) AS v(gallery,title,artist,description,file) JOIN galleries g ON g.title=v.gallery ORDER BY g.id, CASE v.file WHEN 'dune-echo' THEN 1 WHEN 'blue-pavilion' THEN 2 WHEN 'botanical-signal' THEN 3 WHEN 'nocturne' THEN 1 WHEN 'olive-ridge' THEN 2 WHEN 'still-life' THEN 3 WHEN 'soft-geometry' THEN 1 WHEN 'red-contours' THEN 2 ELSE 3 END;
