const RIDE_DEFS = {
  drop_tower: 'thrill', pirate_ship: 'thrill', roller_coaster: 'thrill', hyper_coaster: 'thrill',
  giant_pendulum: 'thrill', sling_shot: 'thrill',
  carousel: 'family', bumper_cars: 'family', spinning_teacups: 'family', swing_ride: 'family',
  ferris_wheel: 'family', scenic_train: 'family',
  mini_planes: 'kids', kiddie_coaster: 'kids', playground: 'kids', frog_hopper: 'kids',
  water_slides: 'water', log_flume: 'water', lazy_river: 'water', splash_pads: 'water'
};

const FOOD_DEFS = new Set([
  'restaurant', 'pizza_place', 'burger_rest', 'food_court',
  'coffee_shop', 'outdoor_cafe', 'ice_cream', 'juice_shop', 'snack_stand', 'dessert_shop'
]);

const SHOP_DEFS = new Set([
  'gift_shop', 'toy_shop', 'clothing_store', 'souvenir_shop', 'candy_shop', 'photo_shop'
]);

const FACILITY_DEFS = new Set([
  'toilets', 'first_aid', 'ticket_booth', 'info_desk', 'parking', 'picnic_area'
]);

const DECOR_DEFS = new Set([
  'bench', 'lamp', 'tree', 'palm_tree', 'flowers', 'fountain', 'garden_arch'
]);

const BASE_TARGETS = {
  1: 4,   // 1 star: very few visitors (2-6)
  2: 12,  // 2 stars: few visitors (7-15)
  3: 24,  // 3 stars: moderate (16-32)
  4: 44,  // 4 stars: high (33-55)
  5: 72   // 5 stars: very high (56-90)
};

export function computeParkRating(park) {
  const entities = Array.isArray(park.entities) ? park.entities : [];
  const reasons = [];

  const rides = [];
  const rideCategories = new Set();
  const uniqueRideTypes = new Set();
  let foods = 0;
  let shops = 0;
  let facilities = 0;
  let decors = 0;
  let benches = 0;
  let toilets = 0;
  let firstAid = 0;
  let brokenCount = 0;
  let conditionSum = 0;
  let priceSum = 0;

  for (const e of entities) {
    const rideCat = RIDE_DEFS[e.defId];
    if (rideCat) {
      rides.push(e);
      rideCategories.add(rideCat);
      uniqueRideTypes.add(e.defId);
      conditionSum += Number.isFinite(e.condition) ? e.condition : 100;
      if (e.broken) brokenCount += 1;
      priceSum += Number.isFinite(e.price) ? e.price : 8;
    } else if (FOOD_DEFS.has(e.defId)) {
      foods += 1;
    } else if (SHOP_DEFS.has(e.defId)) {
      shops += 1;
    } else if (FACILITY_DEFS.has(e.defId)) {
      facilities += 1;
      if (e.defId === 'toilets') toilets += 1;
      if (e.defId === 'first_aid') firstAid += 1;
    } else if (DECOR_DEFS.has(e.defId)) {
      decors += 1;
      if (e.defId === 'bench') benches += 1;
    }
  }

  // Base 1.0 star
  let score = 1.0;

  // 1. Attraction variety & count (max +1.65)
  const upgradeBonus = Math.min(0.45, rides.reduce((sum, r) => sum + Math.max(0, (r.level || 1) - 1) * 0.08, 0));
  const ridePoints = Math.min(1.0, uniqueRideTypes.size * 0.22) + Math.min(0.65, rideCategories.size * 0.16) + upgradeBonus;
  score += ridePoints;
  if (rides.length >= 4 && rideCategories.size >= 2) {
    reasons.push(`+ Strong ride variety (${rides.length} rides across ${rideCategories.size} categories)`);
  } else if (rides.length === 0) {
    reasons.push('- No rides built yet');
  }

  // 2. Food & restaurant quality (max +0.65)
  const foodPoints = Math.min(0.65, foods * 0.25);
  score += foodPoints;
  if (foods >= 2) reasons.push(`+ Good dining options (${foods} restaurants/cafes)`);
  else if (rides.length >= 2 && foods === 0) reasons.push('- Guests want food and drinks');

  // 3. Shops & facilities / cleanliness (max +0.7)
  const facPoints = Math.min(0.35, shops * 0.15) + Math.min(0.35, facilities * 0.15);
  score += facPoints;
  if (toilets > 0) {
    score += 0.12;
    reasons.push('+ Restrooms improve cleanliness');
  } else if (rides.length >= 3) {
    reasons.push('- Missing restrooms hurts cleanliness');
  }
  if (firstAid > 0) {
    score += 0.1;
    reasons.push('+ First-aid center boosts safety');
  }

  // 4. Decorations & seating (max +0.55)
  const decorPoints = Math.min(0.45, decors * 0.08) + Math.min(0.1, benches * 0.04);
  score += decorPoints;
  if (decors >= 4) reasons.push(`+ Well-decorated plaza (${decors} scenery items)`);
  else if (decors === 0 && rides.length >= 1) reasons.push('- Needs trees, benches, and lights');

  // 5. Pricing fairness (-0.6 to +0.25)
  const avgRidePrice = rides.length ? priceSum / rides.length : 0;
  const entrance = Number(park.entranceFee) || 0;
  if (entrance <= 12 && avgRidePrice <= 15) {
    score += 0.25;
    reasons.push('+ Fair ticket pricing');
  } else if (entrance > 35 || avgRidePrice > 30) {
    score -= 0.55;
    reasons.push('- High ticket prices lower satisfaction');
  } else if (entrance > 22 || avgRidePrice > 22) {
    score -= 0.25;
    reasons.push('- Slightly expensive tickets');
  }

  // 6. Safety & maintenance penalty
  const avgCondition = rides.length ? conditionSum / rides.length : 100;
  if (brokenCount > 0) {
    score -= Math.min(0.8, brokenCount * 0.3);
    reasons.push(`- ${brokenCount} broken ride(s) need repair`);
  } else if (rides.length > 0 && avgCondition >= 85) {
    score += 0.15;
    reasons.push('+ Rides are safe and well-maintained');
  }

  // 7. Queue wait estimate penalty if crowded relative to rides
  const activeAI = Number(park.aiVisitors) || 0;
  const rideCapacityRatio = rides.length > 0 ? activeAI / (rides.length * 10) : 0;
  const queuePenalty = rideCapacityRatio > 2.2 ? 0.35 : (rideCapacityRatio > 1.5 ? 0.15 : 0);
  if (queuePenalty > 0) {
    score -= queuePenalty;
    reasons.push('- Long queue wait times');
  }

  // 8. Cleanliness & satisfaction readout
  const cleanliness = Math.max(25, Math.min(100, Math.round(62 + toilets * 14 + decors * 2 - Math.max(0, activeAI - 20) * 0.35)));
  const clampedScore = Math.max(1.0, Math.min(5.0, Number(score.toFixed(2))));
  const stars = Math.max(1, Math.min(5, Math.round(clampedScore)));
  const satisfaction = Math.max(20, Math.min(100, Math.round(clampedScore * 19 + (brokenCount === 0 ? 5 : -8))));
  const reputation = Math.round(clampedScore * 200 + (park.totalVisitorVisits || 0) * 2);

  // Target AI population driven directly by star rating + subtle capacity scaling
  const expandBonus = (Number(park.expandTier) || 0) * 3;
  const targetVisitors = Math.max(
    2,
    Math.min(90, Math.round(BASE_TARGETS[stars] + (clampedScore - stars) * 6 + expandBonus))
  );

  return {
    score: clampedScore,
    stars,
    satisfaction,
    cleanliness,
    reputation,
    targetVisitors,
    ridesCount: rides.length,
    foodCount: foods,
    shopCount: shops,
    facilityCount: facilities,
    decorCount: decors,
    reasons: reasons.slice(0, 6)
  };
}
