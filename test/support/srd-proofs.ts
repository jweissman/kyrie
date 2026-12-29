// Kept independently of the concordance so losing a version's play proof fails the census.
export const provedEnhancementsAndRestoration = [
  'ghost_sound', 'ventriloquism', 'animate_rope', 'chill_touch',
  'flaming_sphere', 'gust_of_wind', 'black_tentacles', 'wall_of_fire',
  'telekinesis', 'veil', 'hold_portal', 'arcane_lock',
  'wall_of_ice', 'wall_of_force', 'wall_of_stone', 'wall_of_iron',
  'passwall', 'stone_shape', 'phase_door', 'locate_creature',
  'stone_shape_divine', 'wall_of_stone_divine', 'phase_door_travel',
  'fire_shield_divine', 'prismatic_sphere_divine', 'wind_wall_air',
  'gaseous_form_divine', 'clairaudience_clairvoyance_divine', 'protection_from_spells_divine',
  'mages_disjunction_divine', 'disguise_self_divine', 'false_vision_divine',
  'mislead_divine', 'screen_divine', 'polymorph_any_object_divine',
  'teleport_travel',
  'guidance', 'virtue', 'remove_paralysis',
  'searing_light', 'freedom_of_movement', 'neutralize_poison',
  'poison_divine', 'air_walk', 'greater_command',
  'slay_living', 'flame_strike', 'righteous_might',
  'break_enchantment', 'break_enchantment_arcane',
  'glyph_of_warding_divine', 'wind_wall_divine', 'dismissal_divine',
  'repulsion_divine', 'symbol_of_sleep_divine', 'symbol_of_pain_divine',
  'soul_bind_divine', 'refuge_token_divine', 'astral_projection_divine',
  'scrying_divine', 'augury_divine',
  'erase', 'arcane_eye', 'clairaudience_clairvoyance', 'false_vision', 'detect_scrying', 'blight',
  'hypnotism', 'disguise_self', 'seeming', 'sleet_storm', 'wind_wall',
  'web', 'grease', 'mount', 'phantom_steed',
  'bulls_strength', 'cats_grace', 'cats_grace_mass', 'eagles_splendor',
  'foxs_cunning', 'foxs_cunning_mass', 'owls_wisdom', 'cure_light_mass',
  'cure_moderate_mass', 'cure_serious_mass', 'cure_critical_mass', 'dispel_magic',
  'divine_power', 'resurrect', 'restoration', 'major_restoration', 'minor_restoration', 'stoneskin_arcane', 'true_sight',
];
export const armedAndRisen = [
  'gnoll_guard', 'wolf/wolf_skeleton', 'owlbear/owlbear_skeleton', 'chimera/chimera_skeleton',
  'kobold_zombie', 'ogre_zombie', 'wyvern/wyvern_zombie', 'grey_render/gray_render_zombie',
];
export const venomousBreeds = [
  'centipede/tiny_centipede', 'centipede/small_centipede', 'centipede/large_centipede',
  'centipede/huge_centipede', 'centipede/gargantuan_centipede', 'centipede/colossal_centipede',
  'spider/tiny_spider', 'spider/medium_spider', 'spider/large_spider',
  'spider/huge_spider', 'spider/gargantuan_spider', 'spider/colossal_spider',
  'snake/tiny_viper', 'snake/small_viper', 'snake/medium_viper',
  'snake/large_viper', 'snake/huge_viper',
];
export const provedVersions = [
  'mnemonic_enhancer', 'mages_lucubration', 'spider_climb', 'levitate', 'expeditious_retreat',
  'jump', 'gaseous_form', 'water_breathing', 'tongues', 'water_breathing_divine', 'tongues_divine',
  'arcane_mark', 'detect_magic', 'detect_magic_divine', 'read_magic', 'read_magic_divine',
  'keen_edge', 'align_weapon', 'disrupting_weapon',
  'cause_fear_arcane', 'curse', 'cause_blindness', 'light_divine', 'bulls_strength_mass_arcane',
  'owls_wisdom_mass_arcane', 'eagles_splendor_mass_arcane', 'bears_endurance_mass', 'resistance_divine',
  'true_seeing_divine', 'protection_from_energy_arcane', 'dispel_magic_divine', 'greater_dispel_magic_divine',
  'enlarge', 'aid', 'false_life',
];

export const fireElementals = ['small', 'medium', 'large', 'huge', 'greater', 'elder']
  .map(size => 'elemental/' + size + '_fire_elemental');
export const summonedBreeds = ['eagle/roc', 'pegasus/hippogriff', 'monkey/dire_ape', 'monkey/girallon'];
