function hex(h) {
  return [
    parseInt(h.slice(1, 3), 16) / 255,
    parseInt(h.slice(3, 5), 16) / 255,
    parseInt(h.slice(5, 7), 16) / 255
  ];
}

export const palettes = {
  'cyberpunk-shaman': {
    name: 'Cyberpunk Shaman',
    colors: [
      hex('#000000'),
      hex('#1a0033'),
      hex('#0066ff'),
      hex('#00ffff'),
      hex('#39ff14'),
      hex('#ffff00'),
      hex('#ff00ff'),
      hex('#ff0033'),
    ]
  },
  'void-ritual': {
    name: 'Void Ritual',
    colors: [
      hex('#050010'),
      hex('#1a0044'),
      hex('#4a00e0'),
      hex('#7b2fff'),
      hex('#00f5d4'),
      hex('#008080'),
      hex('#2d0050'),
      hex('#0066aa'),
    ]
  },
  'neon-ceremony': {
    name: 'Neon Ceremony',
    colors: [
      hex('#ff0000'),
      hex('#ff6600'),
      hex('#ffff00'),
      hex('#39ff14'),
      hex('#00ffff'),
      hex('#0066ff'),
      hex('#ff00ff'),
      hex('#ff0066'),
    ]
  },
  'ember-spirit': {
    name: 'Ember Spirit',
    colors: [
      hex('#0a0005'),
      hex('#2d0020'),
      hex('#660000'),
      hex('#cc3300'),
      hex('#ff6600'),
      hex('#ffaa00'),
      hex('#ffdd44'),
      hex('#ff4488'),
    ]
  }
};

export function getPalette(name) {
  return palettes[name] || palettes['cyberpunk-shaman'];
}

export function getPaletteNames() {
  return Object.keys(palettes);
}
