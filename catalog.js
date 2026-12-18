export const STARTING_MONEY = 5000;
export const TILE_SIZE = 4;
export const GRID_MAX = 26;
export const EXPAND_TIERS = [
  { size: 10, cost: 0 },
  { size: 14, cost: 2500 },
  { size: 18, cost: 6000 },
  { size: 22, cost: 11000 },
  { size: 26, cost: 17500 }
];

export const SHOP_CATEGORIES = [
  { id: 'thrill', label: 'Thrill Rides' },
  { id: 'family', label: 'Family Rides' },
  { id: 'kids', label: "Children's Rides" },
  { id: 'water', label: 'Water Rides' },
  { id: 'restaurants', label: 'Restaurants' },
  { id: 'cafes', label: 'Cafes & Food Stalls' },
  { id: 'retail', label: 'Retail Shops' },
  { id: 'facilities', label: 'Park Facilities' },
  { id: 'staff_bld', label: 'Staff Buildings' },
  { id: 'decor', label: 'Decor, Paths & Trees' }
];

export const CATALOG = [
  // THRILL RIDES
  { id: 'drop_tower', name: 'Drop Tower', category: 'thrill', cost: 4200, size: [2, 2], capacity: 8, excitement: 4.7, defaultPrice: 14, opCost: 26, duration: 11, glb: 'drop_tower.glb', desc: 'High-altitude vertical free-fall tower.' },
  { id: 'pirate_ship', name: 'Pirate Ship', category: 'thrill', cost: 3600, size: [3, 2], capacity: 12, excitement: 4.4, defaultPrice: 12, opCost: 22, duration: 12, glb: 'pirate_ship.glb', desc: 'Giant swinging galleon reaching near-vertical arcs.' },
  { id: 'roller_coaster', name: 'Roller Coaster', category: 'thrill', cost: 7500, size: [4, 3], capacity: 12, excitement: 4.9, defaultPrice: 20, opCost: 42, duration: 14, glb: 'roller_coaster.glb', desc: 'Steel coaster with lift hill, drops and banked curves.' },
  { id: 'hyper_coaster', name: 'Hyper Coaster', category: 'thrill', cost: 14500, size: [5, 4], capacity: 16, excitement: 5.0, defaultPrice: 28, opCost: 65, duration: 16, glb: 'hyper_coaster.glb', desc: 'Signature mega coaster dominating the park skyline.' },
  { id: 'giant_pendulum', name: 'Giant Pendulum', category: 'thrill', cost: 8800, size: [3, 3], capacity: 12, excitement: 4.9, defaultPrice: 22, opCost: 48, duration: 12, glb: 'giant_thrill.glb', desc: 'Spinning gondola swinging 120 degrees in the sky.' },
  { id: 'sling_shot', name: 'Slingshot Launch', category: 'thrill', cost: 6400, size: [2, 2], capacity: 2, excitement: 4.8, defaultPrice: 24, opCost: 30, duration: 9, glb: 'sling_shot.glb', desc: 'Twin-tower catapult launching riders skyward.' },

  // FAMILY RIDES
  { id: 'carousel', name: 'Grand Carousel', category: 'family', cost: 1400, size: [2, 2], capacity: 10, excitement: 3.1, defaultPrice: 6, opCost: 10, duration: 9, glb: 'carousel.glb', desc: 'Classic gilded merry-go-round with bobbing horses.' },
  { id: 'bumper_cars', name: 'Bumper Cars', category: 'family', cost: 1850, size: [2, 2], capacity: 8, excitement: 3.5, defaultPrice: 8, opCost: 12, duration: 10, glb: 'bumper_cars.glb', desc: 'Neon pavilion arena with colliding electric cars.' },
  { id: 'spinning_teacups', name: 'Spinning Teacups', category: 'family', cost: 1600, size: [2, 2], capacity: 8, excitement: 3.4, defaultPrice: 7, opCost: 11, duration: 9, glb: 'spinning_rides.glb', desc: 'Porcelain teacups spinning on a rotating saucer deck.' },
  { id: 'swing_ride', name: 'Wave Swinger', category: 'family', cost: 2200, size: [2, 2], capacity: 12, excitement: 3.8, defaultPrice: 9, opCost: 15, duration: 10, glb: 'swing_ride.glb', desc: 'Flying chain swings soaring beneath a painted canopy.' },
  { id: 'ferris_wheel', name: 'Ferris Wheel', category: 'family', cost: 3400, size: [2, 3], capacity: 16, excitement: 4.1, defaultPrice: 11, opCost: 20, duration: 15, glb: 'ferris_wheel.glb', desc: 'Panoramic illuminated wheel with enclosed glass cabins.' },
  { id: 'scenic_train', name: 'Park Train Station', category: 'family', cost: 2900, size: [3, 2], capacity: 16, excitement: 3.2, defaultPrice: 6, opCost: 16, duration: 14, glb: 'scenic_train.glb', desc: 'Vintage steam train station circling the gardens.' },

  // CHILDREN'S RIDES
  { id: 'mini_planes', name: 'Mini Airplanes', category: 'kids', cost: 900, size: [2, 2], capacity: 6, excitement: 2.6, defaultPrice: 4, opCost: 6, duration: 8, glb: 'mini_planes.glb', desc: 'Gentle spinning biplanes for young guests.' },
  { id: 'kiddie_coaster', name: 'Junior Coaster', category: 'kids', cost: 1650, size: [3, 2], capacity: 8, excitement: 3.0, defaultPrice: 6, opCost: 9, duration: 9, glb: 'kiddie_coaster.glb', desc: 'Friendly caterpillar coaster designed for families.' },
  { id: 'playground', name: 'Kids Playground', category: 'kids', cost: 750, size: [2, 2], capacity: 10, excitement: 2.4, defaultPrice: 2, opCost: 4, duration: 12, glb: 'playground.glb', desc: 'Slides, climbing nets and soft safety turf.' },
  { id: 'frog_hopper', name: 'Frog Hopper', category: 'kids', cost: 1100, size: [1, 1], capacity: 6, excitement: 2.8, defaultPrice: 4, opCost: 6, duration: 8, glb: 'frog_hopper.glb', desc: 'Bouncing mini drop tower made for children.' },

  // WATER RIDES
  { id: 'water_slides', name: 'Spiral Water Slides', category: 'water', cost: 3900, size: [2, 3], capacity: 8, excitement: 4.3, defaultPrice: 12, opCost: 22, duration: 10, glb: 'water_slides.glb', desc: 'Twin spiral water chutes dropping into a pool.' },
  { id: 'log_flume', name: 'Log Flume', category: 'water', cost: 4800, size: [3, 3], capacity: 8, excitement: 4.5, defaultPrice: 14, opCost: 26, duration: 13, glb: 'log_flume.glb', desc: 'Carved timber boats splashing down a waterfall drop.' },
  { id: 'lazy_river', name: 'Lazy River', category: 'water', cost: 3100, size: [3, 3], capacity: 12, excitement: 3.0, defaultPrice: 8, opCost: 16, duration: 16, glb: 'lazy_river.glb', desc: 'Relaxing drifting river loop with inner tubes.' },
  { id: 'splash_pads', name: 'Splash Fountain Zone', category: 'water', cost: 1300, size: [2, 2], capacity: 10, excitement: 2.9, defaultPrice: 3, opCost: 7, duration: 10, glb: 'splash_pads.glb', desc: 'Interactive cooling water jets for kids and families.' },

  // RESTAURANTS
  { id: 'restaurant', name: 'Bistro Restaurant', category: 'restaurants', cost: 1800, size: [2, 2], capacity: 8, excitement: 0.6, defaultPrice: 16, opCost: 12, hungerRestore: 90, thirstRestore: 55, glb: 'restaurant.glb', desc: 'Full-service restaurant with outdoor patio seating.' },
  { id: 'pizza_place', name: 'Pizza Restaurant', category: 'restaurants', cost: 1450, size: [2, 2], capacity: 8, excitement: 0.5, defaultPrice: 13, opCost: 10, hungerRestore: 80, thirstRestore: 30, glb: 'pizza_place.glb', desc: 'Wood-fired pizza parlor with brick oven interior.' },
  { id: 'burger_rest', name: 'Burger Diner', category: 'restaurants', cost: 1250, size: [2, 1], capacity: 6, excitement: 0.4, defaultPrice: 11, opCost: 8, hungerRestore: 75, thirstRestore: 25, glb: 'burger_shop.glb', desc: 'Classic diner serving fresh burgers and fries.' },
  { id: 'food_court', name: 'Grand Food Court', category: 'restaurants', cost: 3200, size: [3, 2], capacity: 16, excitement: 0.9, defaultPrice: 15, opCost: 20, hungerRestore: 95, thirstRestore: 70, glb: 'food_court.glb', desc: 'Multi-cuisine dining hall with indoor tables.' },

  // CAFES & FOOD STALLS
  { id: 'coffee_shop', name: 'Coffee Shop', category: 'cafes', cost: 950, size: [1, 1], capacity: 6, excitement: 0.4, defaultPrice: 7, opCost: 6, hungerRestore: 20, thirstRestore: 65, glb: 'coffee_shop.glb', desc: 'Espresso bar with warm aroma and terrace chairs.' },
  { id: 'outdoor_cafe', name: 'Outdoor Garden Cafe', category: 'cafes', cost: 1350, size: [2, 2], capacity: 8, excitement: 0.6, defaultPrice: 10, opCost: 8, hungerRestore: 45, thirstRestore: 65, glb: 'outdoor_cafe.glb', desc: 'Shaded pergola cafe with umbrellas and plants.' },
  { id: 'ice_cream', name: 'Ice Cream Shop', category: 'cafes', cost: 720, size: [1, 1], capacity: 4, excitement: 0.4, defaultPrice: 6, opCost: 5, hungerRestore: 30, thirstRestore: 40, glb: 'ice_cream.glb', desc: 'Gelato and soft-serve booth.' },
  { id: 'juice_shop', name: 'Juice Bar', category: 'cafes', cost: 680, size: [1, 1], capacity: 4, excitement: 0.3, defaultPrice: 6, opCost: 5, hungerRestore: 10, thirstRestore: 85, glb: 'juice_shop.glb', desc: 'Fresh fruit smoothies and chilled juices.' },
  { id: 'snack_stand', name: 'Popcorn & Snack Stand', category: 'cafes', cost: 480, size: [1, 1], capacity: 4, excitement: 0.2, defaultPrice: 5, opCost: 3, hungerRestore: 35, thirstRestore: 10, glb: 'snack_stand.glb', desc: 'Popcorn, pretzels and churros.' },
  { id: 'dessert_shop', name: 'Dessert Bakery', category: 'cafes', cost: 880, size: [1, 1], capacity: 5, excitement: 0.4, defaultPrice: 8, opCost: 6, hungerRestore: 50, thirstRestore: 20, glb: 'dessert_shop.glb', desc: 'Pastries, waffles and cupcakes.' },

  // RETAIL SHOPS
  { id: 'gift_shop', name: 'Gift Shop', category: 'retail', cost: 1100, size: [2, 1], capacity: 6, excitement: 0.4, defaultPrice: 14, opCost: 7, glb: 'gift_shop.glb', desc: 'Keychains, mugs, plushies and park keepsakes.' },
  { id: 'toy_shop', name: 'Toy Store', category: 'retail', cost: 1200, size: [2, 1], capacity: 6, excitement: 0.5, defaultPrice: 18, opCost: 8, glb: 'toy_shop.glb', desc: 'Toys and games adored by children.' },
  { id: 'clothing_store', name: 'Apparel Boutique', category: 'retail', cost: 1400, size: [2, 2], capacity: 6, excitement: 0.5, defaultPrice: 22, opCost: 9, glb: 'clothing_store.glb', desc: 'Hoodies, caps and souvenir t-shirts.' },
  { id: 'souvenir_shop', name: 'Souvenir Kiosk', category: 'retail', cost: 750, size: [1, 1], capacity: 4, excitement: 0.3, defaultPrice: 10, opCost: 5, glb: 'souvenir_shop.glb', desc: 'Compact postcard and magnet booth.' },
  { id: 'candy_shop', name: 'Candy Emporium', category: 'retail', cost: 920, size: [1, 1], capacity: 5, excitement: 0.5, defaultPrice: 9, opCost: 6, glb: 'candy_shop.glb', desc: 'Colorful sweets, gummies and cotton candy.' },
  { id: 'photo_shop', name: 'Photography Studio', category: 'retail', cost: 980, size: [1, 1], capacity: 4, excitement: 0.4, defaultPrice: 12, opCost: 6, glb: 'photo_shop.glb', desc: 'Ride photo prints and framed portraits.' },

  // PARK FACILITIES
  { id: 'toilets', name: 'Restroom Pavilion', category: 'facilities', cost: 520, size: [1, 1], capacity: 6, excitement: 0, defaultPrice: 0, opCost: 4, glb: 'toilets.glb', desc: 'Clean tiled park bathrooms.' },
  { id: 'first_aid', name: 'First-Aid Center', category: 'facilities', cost: 850, size: [1, 1], capacity: 4, excitement: 0.3, defaultPrice: 0, opCost: 6, glb: 'first_aid.glb', desc: 'Medical clinic boosting park safety rating.' },
  { id: 'ticket_booth', name: 'Ticket Office', category: 'facilities', cost: 450, size: [1, 1], capacity: 0, excitement: 0.25, defaultPrice: 0, opCost: 3, glb: 'ticket_booth.glb', desc: 'Speeds up visitor entry at the front plaza.' },
  { id: 'info_desk', name: 'Information Center', category: 'facilities', cost: 600, size: [1, 1], capacity: 0, excitement: 0.35, defaultPrice: 0, opCost: 4, glb: 'info_desk.glb', desc: 'Maps, directions and lost-and-found.' },
  { id: 'parking', name: 'Parking Area', category: 'facilities', cost: 900, size: [3, 2], capacity: 0, excitement: 0.2, defaultPrice: 0, opCost: 3, glb: 'parking.glb', desc: 'Boosts guest arrival cap.' },
  { id: 'picnic_area', name: 'Picnic Area', category: 'facilities', cost: 420, size: [2, 1], capacity: 6, excitement: 0.3, defaultPrice: 0, opCost: 1, glb: 'picnic_area.glb', desc: 'Shaded wooden picnic tables for families.' },

  // STAFF BUILDINGS
  { id: 'staff_room', name: 'Employee Lounge', category: 'staff_bld', cost: 780, size: [2, 1], capacity: 0, excitement: 0, defaultPrice: 0, opCost: 5, glb: 'staff_room.glb', desc: 'Rest building keeping staff productive.' },
  { id: 'workshop', name: 'Maintenance Workshop', category: 'staff_bld', cost: 1150, size: [2, 2], capacity: 0, excitement: 0, defaultPrice: 0, opCost: 7, glb: 'workshop.glb', desc: 'Reduces ride wear and speeds mechanic repairs.' },

  // DECOR, PATHS, FURNITURE & TREES
  { id: 'path', name: 'Cobblestone Path', category: 'decor', cost: 25, size: [1, 1], capacity: 0, excitement: 0, defaultPrice: 0, opCost: 0, desc: 'Connects entrances, shops and rides.' },
  { id: 'road', name: 'Park Asphalt Road', category: 'decor', cost: 35, size: [1, 1], capacity: 0, excitement: 0, defaultPrice: 0, opCost: 0, desc: 'Wide paved boulevard with curb edging.' },
  { id: 'bench', name: 'Wooden Bench', category: 'decor', cost: 80, size: [1, 1], capacity: 2, excitement: 0.1, defaultPrice: 0, opCost: 0, glb: 'bench.glb', desc: 'Comfortable seat for resting guests.' },
  { id: 'lamp', name: 'Victorian Streetlight', category: 'decor', cost: 110, size: [1, 1], capacity: 0, excitement: 0.15, defaultPrice: 0, opCost: 1, glb: 'lamp.glb', desc: 'Warm nighttime illumination.' },
  { id: 'tree', name: 'Oak Tree', category: 'decor', cost: 120, size: [1, 1], capacity: 0, excitement: 0.2, defaultPrice: 0, opCost: 0, glb: 'tree.glb', desc: 'Detailed canopy tree adding shade.' },
  { id: 'palm_tree', name: 'Palm Tree', category: 'decor', cost: 140, size: [1, 1], capacity: 0, excitement: 0.22, defaultPrice: 0, opCost: 0, glb: 'palm_tree.glb', desc: 'Resort-style palm for sunny walkways.' },
  { id: 'flowers', name: 'Flower Garden Bed', category: 'decor', cost: 65, size: [1, 1], capacity: 0, excitement: 0.15, defaultPrice: 0, opCost: 0, glb: 'flowers.glb', desc: 'Colorful blooming planter bed.' },
  { id: 'fountain', name: 'Plaza Fountain', category: 'decor', cost: 820, size: [1, 1], capacity: 0, excitement: 0.7, defaultPrice: 0, opCost: 3, glb: 'fountain.glb', desc: 'Tiered stone fountain with water jets.' },
  { id: 'garden_arch', name: 'Floral Garden Arch', category: 'decor', cost: 340, size: [1, 1], capacity: 0, excitement: 0.4, defaultPrice: 0, opCost: 0, glb: 'garden_arch.glb', desc: 'Romantic photo spot for families and couples.' }
];

export const CATALOG_MAP = Object.fromEntries(CATALOG.map(c => [c.id, c]));
