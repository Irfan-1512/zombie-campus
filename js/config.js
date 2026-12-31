/* ============================================================================
 * src/design/layout.js
 * Agent 1: Campus Layout Designer & Game Map Architect
 * 520m x 440m College Campus Masterplan (Three.js r128, 1 unit = 1m, Y-up)
 * Global export: window.CAMPUS_LAYOUT
 * ============================================================================ */
(function (global) {
  'use strict';

  var CAMPUS_CONFIG = {
    worldBounds: { minX: -260, maxX: 260, minZ: -220, maxZ: 220, width: 520, depth: 440 },
    wallBounds: { minX: -235, maxX: 235, minZ: -195, maxZ: 195, width: 470, depth: 390, height: 3.2, thickness: 0.8 },
    gates: {
      southMain: { id: 'south_main_gate', name: 'South Main Gate', x: 0, y: 0, z: 195, width: 16, facing: 'north' },
      eastService: { id: 'east_service_gate', name: 'East Service Gate', x: 235, y: 0, z: 0, width: 12, facing: 'west' },
      westHostel: { id: 'west_hostel_gate', name: 'West Hostel Gate', x: -235, y: 0, z: 110, width: 12, facing: 'east' }
    },
    zones: {
      academicCore: { id: 'academic_core', label: 'Academic Core', minX: -95, maxX: 95, minZ: -140, maxZ: -5 },
      studentLife: { id: 'student_life', label: 'Student Life & Commons', minX: -95, maxX: 95, minZ: 5, maxZ: 195 },
      hostels: { id: 'hostels', label: 'Hostels & Residential', minX: -201, maxX: -105, minZ: -140, maxZ: 105 },
      sportsComplex: { id: 'sports_complex', label: 'Sports Complex', minX: 105, maxX: 201, minZ: 5, maxZ: 171 },
      lakefront: { id: 'lakefront', label: 'Nature & Lakefront', minX: 105, maxX: 201, minZ: -140, maxZ: -5 },
      utilitiesTransit: { id: 'utilities_transit', label: 'Utilities & Transit', minX: -201, maxX: -105, minZ: 115, maxZ: 171 }
    }
  };

  var BUILDINGS = [
    // 1. Academic Core (Center-North)
    { id: 'admin_clock_tower', name: 'Main Admin Clock Tower Block', category: 'clocktower', x: 0, z: -120, width: 44, depth: 22, height: 14, floors: 3, rotation: 0, roofType: 'clock_tower_gable', accentColor: '#b45309', label: 'ADMIN BLOCK', wallMat: 'brick' },
    { id: 'cse_it_block', name: 'CSE & IT Block', category: 'academic', x: -62, z: -102, width: 42, depth: 24, height: 16, floors: 4, rotation: 0, roofType: 'flat_parapet', accentColor: '#2563eb', label: 'CSE & IT', wallMat: 'brick' },
    { id: 'ece_mech_block', name: 'ECE & Mechanical Block', category: 'academic', x: 62, z: -102, width: 42, depth: 24, height: 16, floors: 4, rotation: 0, roofType: 'flat_parapet', accentColor: '#0284c7', label: 'ECE / MECH', wallMat: 'brick' },
    { id: 'science_labs_block', name: 'Science & Labs Block', category: 'academic', x: -62, z: -36, width: 42, depth: 24, height: 14, floors: 3, rotation: 0, roofType: 'pitched', accentColor: '#0d9488', label: 'SCIENCE & LABS', wallMat: 'plaster' },
    { id: 'central_library', name: 'Central Library', category: 'library', x: 0, z: -30, width: 28, depth: 28, height: 11, floors: 2, rotation: 0, roofType: 'circular_dome', accentColor: '#92400e', label: 'LIBRARY', wallMat: 'cream' },
    { id: 'amphitheater', name: 'Open-Air Amphitheater', category: 'amphitheater', x: 62, z: -36, width: 36, depth: 28, height: 5, floors: 1, rotation: 0, roofType: 'open_tiered_semicircle', accentColor: '#d97706', label: 'AMPHITHEATER' },

    // 2. Student Life & Commons (Center-South)
    { id: 'cafeteria', name: 'Cafeteria & Food Court', category: 'cafeteria', x: -56, z: 48, width: 40, depth: 26, height: 8, floors: 2, rotation: 0, roofType: 'modern_cantilever', accentColor: '#ea580c', label: 'CAFETERIA' },
    { id: 'auditorium', name: 'Auditorium & Student Union', category: 'auditorium', x: 54, z: 48, width: 44, depth: 30, height: 14, floors: 2, rotation: 0, roofType: 'curved_vault', accentColor: '#6e1f2d', label: 'AUDITORIUM' },
    { id: 'clinic_bookstore', name: 'Campus Clinic & Bookstore', category: 'academic', x: -56, z: 86, width: 36, depth: 16, height: 6, floors: 1, rotation: 0, roofType: 'flat_parapet', accentColor: '#16a34a', label: 'CLINIC & BOOKS', wallMat: 'cream' },
    { id: 'guard_house', name: 'Main Gate Guard House', category: 'gatehouse_cabin', x: 16, z: 185, width: 6, depth: 5, height: 4, floors: 1, rotation: 0, roofType: 'hip_overhang', accentColor: '#475569', label: 'SECURITY' },

    // 3. Hostels / Residential (West)
    { id: 'boys_hostel_a', name: 'Boys Hostel A', category: 'hostel', x: -178, z: -98, width: 28, depth: 42, height: 14, floors: 4, rotation: 0, roofType: 'flat_parapet', accentColor: '#1d2d50', label: 'BOYS HOSTEL A', wallMat: 'cream' },
    { id: 'boys_hostel_b', name: 'Boys Hostel B', category: 'hostel', x: -128, z: -98, width: 28, depth: 42, height: 14, floors: 4, rotation: 0, roofType: 'flat_parapet', accentColor: '#1d2d50', label: 'BOYS HOSTEL B', wallMat: 'cream' },
    { id: 'mess_hall', name: 'Dining Mess Hall', category: 'cafeteria', x: -153, z: -38, width: 44, depth: 24, height: 8, floors: 2, rotation: 0, roofType: 'pitched_gable', accentColor: '#d97706', label: 'MESS HALL' },
    { id: 'girls_hostel_a', name: 'Girls Hostel A', category: 'hostel', x: -178, z: 44, width: 28, depth: 42, height: 14, floors: 4, rotation: Math.PI, roofType: 'flat_parapet', accentColor: '#6e1f2d', label: 'GIRLS HOSTEL A', wallMat: 'plaster' },
    { id: 'girls_hostel_b', name: 'Girls Hostel B', category: 'hostel', x: -128, z: 44, width: 28, depth: 42, height: 14, floors: 4, rotation: Math.PI, roofType: 'flat_parapet', accentColor: '#6e1f2d', label: 'GIRLS HOSTEL B', wallMat: 'plaster' },
    { id: 'warden_quarters', name: 'Warden Quarters', category: 'academic', x: -178, z: 86, width: 24, depth: 14, height: 7, floors: 2, rotation: 0, roofType: 'pitched', accentColor: '#64748b', label: 'WARDEN QUARTERS', wallMat: 'plaster' },

    // 4. Sports Complex (East)
    { id: 'stadium_bleachers', name: 'Stadium Bleachers', category: 'bleachers', x: 186, z: 55, width: 14, depth: 64, height: 8, floors: 2, rotation: -Math.PI / 2, roofType: 'canopy_slope', accentColor: '#9e3e34', label: 'BLEACHERS' },
    { id: 'indoor_sports_hall', name: 'Indoor Sports Hall', category: 'sports_hall', x: 122, z: 143, width: 28, depth: 42, height: 11, floors: 2, rotation: 0, roofType: 'arched_truss', accentColor: '#9e3e34', label: 'INDOOR HALL' },

    // 5. Nature & Lakefront (North-East)
    { id: 'lakeside_gazebo', name: 'Lakeside Gazebo', category: 'gazebo', x: 184, z: -66, width: 10, depth: 10, height: 5, floors: 1, rotation: 0, roofType: 'octagonal_pavilion', accentColor: '#78350f', label: 'GAZEBO' },

    // 6. Utilities & Transit (South-West)
    { id: 'water_tower', name: 'Overhead Water Tower', category: 'utility', x: -188, z: 129, width: 12, depth: 12, height: 22, floors: 1, rotation: 0, roofType: 'elevated_tank', accentColor: '#0ea5e9', label: 'WATER TOWER' },
    { id: 'maintenance_shed', name: 'Maintenance Shed', category: 'utility', x: -184, z: 155, width: 24, depth: 14, height: 6, floors: 1, rotation: 0, roofType: 'corrugated_gable', accentColor: '#52525b', label: 'MAINTENANCE' },
    { id: 'solar_array', name: 'Solar Array', category: 'utility', x: -138, z: 134, width: 44, depth: 18, height: 3.5, floors: 1, rotation: 0, roofType: 'tilted_panels', accentColor: '#1e3a8a', label: 'SOLAR ARRAY' },
    { id: 'bus_bay_shelter', name: 'Campus Bus Bay Shelter', category: 'utility', x: -138, z: 158, width: 36, depth: 8, height: 4.2, floors: 1, rotation: 0, roofType: 'cantilever_shelter', accentColor: '#d4a64a', label: 'BUS BAY' }
  ];

  var ROADS = [
    { id: 'south_approach', x: 0, z: 195.5, width: 12, depth: 49, type: 'main_road' },
    { id: 'south_cross_road', x: 0, z: 110, width: 520, depth: 10, type: 'main_road' },
    { id: 'central_ew_road', x: 0, z: 0, width: 520, depth: 10, type: 'main_road' },
    { id: 'north_ring_road', x: 0, z: -145, width: 418, depth: 10, type: 'main_road' },
    { id: 'west_ring_road', x: -100, z: 12.5, width: 10, depth: 325, type: 'main_road' },
    { id: 'east_ring_road', x: 100, z: 12.5, width: 10, depth: 325, type: 'main_road' },
    { id: 'far_west_lane', x: -205, z: 12.5, width: 8, depth: 325, type: 'service_road' },
    { id: 'far_east_lane', x: 205, z: 12.5, width: 8, depth: 325, type: 'service_road' },
    { id: 'south_service_road', x: 0, z: 175, width: 418, depth: 8, type: 'service_road' },
    { id: 'visitor_parking', x: 54, z: 86, width: 44, depth: 22, type: 'parking' },
    { id: 'student_parking', x: -130, z: 86, width: 36, depth: 18, type: 'parking' }
  ];

  var WALKWAYS = [
    { id: 'south_plaza_walk', x: 0, z: 142, width: 6, depth: 56, type: 'walkway' },
    { id: 'central_promenade', x: 0, z: 55, width: 6, depth: 100, type: 'walkway' },
    { id: 'quad_to_library', x: 0, z: -48, width: 6, depth: 16, type: 'walkway' },
    { id: 'quad_to_admin', x: 0, z: -98, width: 6, depth: 24, type: 'walkway' },
    { id: 'quad_ew_walk', x: 0, z: -70, width: 120, depth: 4, type: 'walkway' },
    { id: 'acad_north_cross', x: 0, z: -102, width: 82, depth: 3.5, type: 'walkway' },
    { id: 'acad_south_cross', x: 0, z: -36, width: 82, depth: 3.5, type: 'walkway' },
    { id: 'entrance_plaza', x: 0, z: 142, width: 42, depth: 36, type: 'plaza' },
    { id: 'central_quad_plaza', x: 0, z: -70, width: 38, depth: 34, type: 'plaza' },
    { id: 'cafe_to_union', x: 0, z: 48, width: 70, depth: 4, type: 'walkway' },
    { id: 'clinic_walk', x: -18, z: 86, width: 40, depth: 3.5, type: 'walkway' },
    { id: 'boys_hostel_walk', x: -153, z: -70, width: 4, depth: 56, type: 'walkway' },
    { id: 'girls_hostel_walk', x: -153, z: 44, width: 4, depth: 62, type: 'walkway' },
    { id: 'hostel_ew_link', x: -153, z: -64, width: 88, depth: 3.5, type: 'walkway' },
    { id: 'wooden_footbridge', x: 153, z: -84, width: 4, depth: 22, type: 'wooden_bridge' },
    { id: 'garden_main_path', x: 153, z: -40, width: 76, depth: 3.5, type: 'walkway' },
    { id: 'gazebo_path', x: 175, z: -58, width: 3.5, depth: 22, type: 'walkway' }
  ];

  var SPORTS_AREAS = [
    { id: 'football_track_field', name: 'Football & Track Field', x: 144, z: 55, width: 58, depth: 90, orientation: 'NS', surface: 'turf_and_track' },
    { id: 'basketball_court_1', name: 'Basketball Court 1', x: 147, z: 134, width: 15, depth: 28, orientation: 'NS', surface: 'acrylic_blue' },
    { id: 'basketball_court_2', name: 'Basketball Court 2', x: 166, z: 134, width: 15, depth: 28, orientation: 'NS', surface: 'acrylic_blue' },
    { id: 'tennis_court', name: 'Tennis Court', x: 187, z: 134, width: 16, depth: 32, orientation: 'NS', surface: 'clay_green' },
    { id: 'swimming_pool', name: 'Swimming Pool & Deck', x: 167, z: 161, width: 32, depth: 14, orientation: 'EW', surface: 'pool_deck' }
  ];

  var WATER_BODIES = [
    {
      id: 'duck_pond',
      name: 'Campus Duck Pond',
      type: 'organic_lake',
      waterLevel: -0.05,
      segments: [
        { id: 'lake_main_west', x: 140, z: -96, width: 36, depth: 44, shape: 'ellipse' },
        { id: 'lake_main_east', x: 168, z: -100, width: 34, depth: 38, shape: 'ellipse' },
        { id: 'lake_south_cove', x: 152, z: -74, width: 30, depth: 22, shape: 'ellipse' }
      ]
    },
    {
      id: 'quad_fountain',
      name: 'Central Quad Fountain',
      type: 'fountain_basin',
      waterLevel: 0.4,
      segments: [{ id: 'fountain_ring', x: 0, z: -70, width: 10, depth: 10, shape: 'circle' }]
    }
  ];

  var LAWNS = [
    { id: 'academic_quad_lawn', x: 0, z: -70, width: 170, depth: 125, type: 'manicured_lawn' },
    { id: 'entrance_lawn_west', x: -52, z: 142, width: 72, depth: 48, type: 'manicured_lawn' },
    { id: 'entrance_lawn_east', x: 52, z: 142, width: 72, depth: 48, type: 'manicured_lawn' },
    { id: 'student_life_lawn', x: 0, z: 54, width: 180, depth: 92, type: 'park_lawn' },
    { id: 'boys_hostel_courtyard', x: -153, z: -68, width: 88, depth: 48, type: 'courtyard_lawn' },
    { id: 'girls_hostel_courtyard', x: -153, z: 44, width: 22, depth: 42, type: 'courtyard_lawn' },
    { id: 'botanical_garden', x: 153, z: -40, width: 74, depth: 28, type: 'botanical_garden' },
    { id: 'lakefront_park', x: 153, z: -96, width: 90, depth: 82, type: 'nature_reserve' }
  ];

  var GAME_SPAWNS = {
    playerStart: { id: 'player_start', name: 'South Main Gate', x: 0, y: 0, z: 184, yaw: 0 },
    waypoints: [
      { id: 'wp_gate', name: 'South Gate', x: 0, y: 0, z: 184, yaw: 0 },
      { id: 'wp_admin', name: 'Clock Tower', x: 0, y: 0, z: -98, yaw: 0 },
      { id: 'wp_quad', name: 'Quad Fountain', x: 0, y: 0, z: -56, yaw: 0 },
      { id: 'wp_library', name: 'Central Library', x: 0, y: 0, z: -10, yaw: 0 },
      { id: 'wp_cafeteria', name: 'Cafeteria', x: -28, y: 0, z: 48, yaw: Math.PI / 2 },
      { id: 'wp_auditorium', name: 'Auditorium', x: 24, y: 0, z: 48, yaw: -Math.PI / 2 },
      { id: 'wp_hostels', name: 'Hostel Courtyard', x: -153, y: 0, z: -62, yaw: 0 },
      { id: 'wp_sports', name: 'Football Stadium', x: 144, y: 0, z: 4, yaw: Math.PI },
      { id: 'wp_lake', name: 'Duck Pond', x: 153, y: 0, z: -60, yaw: 0 }
    ]
  };

  function buildColliders() {
    var boxes = [];
    var wb = CAMPUS_CONFIG.wallBounds;
    var t = wb.thickness;

    // Doorway widths matching exact 3D openings in floors.js & adminBlock.js
    var enterableDoorWidths = {
      admin_clock_tower: 10.0,
      cse_it_block: 4.4,
      ece_mech_block: 4.4,
      science_labs_block: 4.2,
      boys_hostel_a: 3.8,
      girls_hostel_a: 3.8,
      cafeteria: 5.0
    };

    for (var i = 0; i < BUILDINGS.length; i++) {
      var b = BUILDINGS[i];
      if (b.category === 'amphitheater' || b.category === 'gazebo') continue;
      var dw = enterableDoorWidths[b.id];
      if (dw) {
        var wt = b.id === 'admin_clock_tower' ? 0.48 : 0.34;
        var minX = b.x - b.width / 2, maxX = b.x + b.width / 2;
        var minZ = b.z - b.depth / 2, maxZ = b.z + b.depth / 2;
        var sideW = (b.width - dw) / 2;
        // Back wall (-Z), Left wall (-X), Right wall (+X)
        boxes.push({ id: 'col_' + b.id + '_n', type: 'building_wall', minX: minX, maxX: maxX, minZ: minZ, maxZ: minZ + wt, maxY: b.height });
        boxes.push({ id: 'col_' + b.id + '_w', type: 'building_wall', minX: minX, maxX: minX + wt, minZ: minZ, maxZ: maxZ, maxY: b.height });
        boxes.push({ id: 'col_' + b.id + '_e', type: 'building_wall', minX: maxX - wt, maxX: maxX, minZ: minZ, maxZ: maxZ, maxY: b.height });
        // Front wall (+Z) split left & right leaving open doorway gap
        boxes.push({ id: 'col_' + b.id + '_sl', type: 'building_wall', minX: minX, maxX: minX + sideW, minZ: maxZ - wt, maxZ: maxZ, maxY: b.height });
        boxes.push({ id: 'col_' + b.id + '_sr', type: 'building_wall', minX: maxX - sideW, maxX: maxX, minZ: maxZ - wt, maxZ: maxZ, maxY: b.height });
      } else {
        boxes.push({
          id: 'col_' + b.id,
          type: 'building',
          minX: b.x - b.width / 2,
          maxX: b.x + b.width / 2,
          minZ: b.z - b.depth / 2,
          maxZ: b.z + b.depth / 2,
          maxY: b.height
        });
      }
    }

    // Perimeter walls with gate openings
    boxes.push({ id: 'wall_north', type: 'wall', minX: wb.minX, maxX: wb.maxX, minZ: wb.minZ - t / 2, maxZ: wb.minZ + t / 2, maxY: wb.height });
    boxes.push({ id: 'wall_south_w', type: 'wall', minX: wb.minX, maxX: -8, minZ: wb.maxZ - t / 2, maxZ: wb.maxZ + t / 2, maxY: wb.height });
    boxes.push({ id: 'wall_south_e', type: 'wall', minX: 8, maxX: wb.maxX, minZ: wb.maxZ - t / 2, maxZ: wb.maxZ + t / 2, maxY: wb.height });
    boxes.push({ id: 'wall_east_n', type: 'wall', minX: wb.maxX - t / 2, maxX: wb.maxX + t / 2, minZ: wb.minZ, maxZ: -6, maxY: wb.height });
    boxes.push({ id: 'wall_east_s', type: 'wall', minX: wb.maxX - t / 2, maxX: wb.maxX + t / 2, minZ: 6, maxZ: wb.maxZ, maxY: wb.height });
    boxes.push({ id: 'wall_west_n', type: 'wall', minX: wb.minX - t / 2, maxX: wb.minX + t / 2, minZ: wb.minZ, maxZ: 104, maxY: wb.height });
    boxes.push({ id: 'wall_west_s', type: 'wall', minX: wb.minX - t / 2, maxX: wb.minX + t / 2, minZ: 116, maxZ: wb.maxZ, maxY: wb.height });

    return boxes;
  }

  var COLLIDERS = buildColliders();

  function isColliding(x, z, radius, colliders, playerY) {
    var r = radius === undefined ? 0.65 : radius;
    var list = colliders || COLLIDERS;
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (playerY !== undefined && c.maxY !== undefined && playerY > c.maxY - 0.1) continue;
      if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) {
        return true;
      }
    }
    return false;
  }

  global.CAMPUS_LAYOUT = {
    CAMPUS_CONFIG: CAMPUS_CONFIG,
    BUILDINGS: BUILDINGS,
    ROADS: ROADS,
    WALKWAYS: WALKWAYS,
    SPORTS_AREAS: SPORTS_AREAS,
    WATER_BODIES: WATER_BODIES,
    LAWNS: LAWNS,
    GAME_SPAWNS: GAME_SPAWNS,
    COLLIDERS: COLLIDERS,
    isColliding: isColliding
  };
})(window);
