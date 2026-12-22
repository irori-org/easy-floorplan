const box = (x, y, w, h) => [
  { x, y },
  { x: x + w, y },
  { x: x + w, y: y + h },
  { x, y: y + h },
];
const wall = (id, x1, y1, x2, y2) => ({ id, x1, y1, x2, y2 });
const furniture = (id, type, x, y, w, h, extra = {}) => ({
  id,
  type,
  x,
  y,
  w,
  h,
  color: '#708791',
  ...extra,
});
const room = (id, name, x, y, w, h, color) => ({
  id,
  name,
  points: box(x, y, w, h),
  color,
  opacity: 0.7,
  showName: false,
  labelSize: 14,
  zoom: true,
});

const ground = {
  id: 'ground',
  name: 'Ground floor',
  short: 'G',
  walls: [
    wall('n', 60, 60, 940, 60),
    wall('e', 940, 60, 940, 660),
    wall('s', 940, 660, 60, 660),
    wall('w', 60, 660, 60, 60),
    wall('middle', 580, 60, 580, 660),
    wall('living', 60, 420, 580, 420),
    wall('kitchen', 580, 310, 940, 310),
    wall('hall', 760, 310, 760, 660),
  ],
  openings: [
    { id: 'door-living', type: 'door', x: 580, y: 365, length: 76, angle: 90, flipV: true },
    { id: 'door-office', type: 'door', x: 420, y: 420, length: 80, angle: 0 },
    { id: 'door-hall', type: 'passage', x: 670, y: 310, length: 90, angle: 0 },
    { id: 'door-bath', type: 'door', x: 760, y: 530, length: 74, angle: 90 },
    { id: 'window-living', type: 'window', x: 300, y: 60, length: 210, angle: 0 },
    { id: 'window-kitchen', type: 'window', x: 790, y: 60, length: 140, angle: 0 },
    { id: 'window-office', type: 'window', x: 280, y: 660, length: 170, angle: 0 },
    { id: 'front-door', type: 'door', x: 670, y: 660, length: 82, angle: 0, entity: 'binary_sensor.front_door' },
  ],
  areas: [
    room('living', 'Living room', 60, 60, 520, 360, '#dbe9e4'),
    room('kitchen', 'Kitchen', 580, 60, 360, 250, '#efe7d7'),
    room('office', 'Studio', 60, 420, 520, 240, '#e0e8ee'),
    room('hall', 'Hall', 580, 310, 180, 350, '#e6e8e2'),
    room('bath', 'Bath', 760, 310, 180, 350, '#dce9ee'),
  ],
  furniture: [
    furniture('sofa', 'sofa', 245, 170, 220, 95),
    furniture('coffee', 'table', 245, 300, 120, 65),
    furniture('plant', 'plant', 110, 360, 45, 45),
    furniture('tv', 'tv', 500, 220, 100, 36, { angle: 90 }),
    furniture('dining', 'roundTable', 825, 222, 100, 92),
    furniture('sink', 'sink', 660, 100, 85, 52),
    furniture('stove', 'stove', 865, 100, 70, 52),
    furniture('desk', 'desk', 225, 530, 180, 80),
    furniture('chair', 'chair', 225, 595, 50, 50),
    furniture('shelf', 'bookcase', 490, 550, 110, 40, { angle: 90 }),
    furniture('stairs', 'stairs', 635, 465, 78, 145, { goToFloor: 'up', color: '#56727b' }),
    furniture('bath', 'bathtub', 890, 405, 66, 140),
    furniture('toilet', 'toilet', 885, 595, 46, 60),
  ],
  items: [
    { id: 'temperature', kind: 'sensor', entity: 'sensor.living_temperature', x: 410, y: 245, icon: 'mdi:thermometer', showState: true, labelSize: 18, size: 32 },
    { id: 'light', kind: 'light', entity: 'light.living_room_rgbww_lights', x: 450, y: 140, icon: 'mdi:ceiling-light', name: 'Ceiling', glow: true, glowRadius: 270, showState: false, size: 36 },
    { id: 'lamp', kind: 'light', entity: 'light.ceiling_lights', x: 150, y: 300, icon: 'mdi:floor-lamp', name: 'Reading lamp', glow: true, glowRadius: 240, showState: false, size: 32 },
    { id: 'kitchen-light', kind: 'light', entity: 'light.kitchen_lights', x: 830, y: 165, icon: 'mdi:lightbulb', name: 'Kitchen', glow: true, glowRadius: 230, showState: false, size: 34 },
  ],
  texts: [
    { id: 'living-name', x: 245, y: 385, text: 'LIVING ROOM', size: 18, color: '#687c82' },
    { id: 'kitchen-name', x: 670, y: 225, text: 'KITCHEN', size: 18, color: '#7e7869' },
    { id: 'office-name', x: 350, y: 615, text: 'STUDIO', size: 18, color: '#687c82' },
    { id: 'hall-name', x: 715, y: 375, text: 'HALL', size: 16, color: '#687c82' },
    { id: 'bath-name', x: 810, y: 625, text: 'BATH', size: 16, color: '#687c82' },
  ],
  trackers: [],
};

const loft = {
  ...ground,
  id: 'loft',
  name: 'First floor',
  short: '1',
  areas: ground.areas.map((a) => ({ ...a })),
  openings: ground.openings.map((o) => ({ ...o })),
  furniture: [
    furniture('bed', 'bed', 270, 230, 180, 200),
    furniture('stairs', 'stairs', 635, 465, 78, 145, { goToFloor: 'down', color: '#56727b' }),
    furniture('guest-bed', 'bed', 785, 205, 125, 175),
    furniture('wardrobe', 'wardrobe', 270, 535, 260, 65),
  ],
  items: [],
  texts: ground.texts.map((t) => ({
    ...t,
    text:
      t.text === 'LIVING ROOM'
        ? 'BEDROOM'
        : t.text === 'KITCHEN'
          ? 'GUEST ROOM'
          : t.text === 'STUDIO'
            ? 'DRESSING'
            : t.text,
  })),
};

export const plan = {
  type: 'custom:easy-floorplan-card',
  width: 1000,
  height: 720,
  grid: 20,
  snap: 0,
  overlayScale: 'plan',
  overlayMinWidth: 640,
  defaultFloor: 'ground',
  view: '2d',
  wallHeight: 48,
  wallOpacity: 0.62,
  furniture3d: true,
  furnitureSeparateSection: true,
  furnitureSectionHeight: 120,
  roomFocus: { controls: true },
  sunlight: true,
  sunShade: false,
  north: 180,
  sunDimming: true,
  sunBrightnessMin: 0.35,
  floors: [ground, loft],
};
