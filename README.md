# 3D Models Directory (Canonical Asset Registry)

All asset paths in code are governed by one single source of truth:
`client/src/config/assetRegistry.js`

## 1. Human Base & Character Roster (`characters/`)

Place your downloaded GLB models inside `client/public/assets/models/characters/`:

### Required Base Fallback Models (2 files minimum)
- `characters/male.glb` — [Basic Human Male](https://sketchfab.com/3d-models/basic-human-male-598d1d1866df48f999fabadb017429d1) by **DNC44 (`@DNC44`)**, License: **Creative Commons Attribution (CC BY)** (attribution required).
- `characters/female.glb` — [Basic Human Female](https://sketchfab.com/3d-models/basic-human-female-aa64062267dc4324a04dfdd15f2d2c42) by **DNC44 (`@DNC44`)**, License: **Creative Commons Attribution (CC BY)** (attribution required).

When numbered character files below are absent, `AssetLoader.loadCharacterVariant()` automatically falls back to `characters/male.glb` or `characters/female.glb` with per-instance cloned PBR materials, outfit/hair/skin variation, and age height scaling.

### Optional 40-Character Unique Roster (`characters/manifest.json`)
- Adult Men: `visitor_man_01.glb` … `visitor_man_10.glb`
- Adult Women: `visitor_woman_01.glb` … `visitor_woman_10.glb`
- Children: `visitor_child_01.glb` … `visitor_child_04.glb`
- Teenagers: `visitor_teen_01.glb` … `visitor_teen_04.glb`
- Staff: `staff_cleaner_01.glb`, `staff_cleaner_02.glb`, `staff_mechanic_01.glb`, `staff_mechanic_02.glb`, `staff_security_01.glb`, `staff_info_01.glb`
- Additional Visitors: `visitor_elder_man_01.glb`, `visitor_elder_woman_01.glb`, `visitor_tourist_01.glb`, `visitor_parent_01.glb`, `visitor_sport_01.glb`, `visitor_colorful_01.glb`

## 2. Rides, Buildings, Facilities & Decor (`models/`)

Place matching `.glb` files directly in `client/public/assets/models/` (exact filenames defined in `client/src/config/catalog.js`):

- **Thrill Rides:** `drop_tower.glb`, `pirate_ship.glb`, `roller_coaster.glb`, `hyper_coaster.glb`, `giant_thrill.glb`, `sling_shot.glb`
- **Family Rides:** `carousel.glb`, `bumper_cars.glb`, `spinning_rides.glb`, `swing_ride.glb`, `ferris_wheel.glb`, `scenic_train.glb`
- **Children's Rides:** `mini_planes.glb`, `kiddie_coaster.glb`, `playground.glb`, `frog_hopper.glb`
- **Water Rides:** `water_slides.glb`, `log_flume.glb`, `lazy_river.glb`, `splash_pads.glb`
- **Restaurants:** `restaurant.glb`, `pizza_place.glb`, `burger_shop.glb`, `food_court.glb`
- **Cafes & Food Stalls:** `coffee_shop.glb`, `outdoor_cafe.glb`, `ice_cream.glb`, `juice_shop.glb`, `snack_stand.glb`, `dessert_shop.glb`
- **Retail Shops:** `gift_shop.glb`, `toy_shop.glb`, `clothing_store.glb`, `souvenir_shop.glb`, `candy_shop.glb`, `photo_shop.glb`
- **Park Facilities:** `toilets.glb`, `first_aid.glb`, `ticket_booth.glb`, `info_desk.glb`, `parking.glb`, `picnic_area.glb`
- **Staff Buildings:** `staff_room.glb`, `workshop.glb`
- **Decor & Trees:** `bench.glb`, `lamp.glb`, `tree.glb`, `palm_tree.glb`, `flowers.glb`, `fountain.glb`, `garden_arch.glb`

*(Note: `path` and `road` use ground tiles and do not require `.glb` files. Missing `.glb` files render as transparent wireframe diagnostic markers—never disguised primitive human cubes.)*
