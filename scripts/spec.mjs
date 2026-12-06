export const DISPLAY_WIDTH = 1200;
export const MIN_SCALE = 2;
export const FLOW_WIDTH = 1920;
// Frame formats a flow can be drawn in. The short side stays near 1080 so type reads the same in each.
// `slot` is the layout slot a site gives that shape (phro-net: projects.js `media`).
export const FORMATS = {
  wide: { width: 1920, height: 1080, ratio: "16:9", slot: "hero, split, detail gallery" },
  square: { width: 1080, height: 1080, ratio: "1:1", slot: "card tile, thumbnail" },
  portrait: { width: 1080, height: 1350, ratio: "4:5", slot: "shelf card, spotlight" },
  tall: { width: 1080, height: 1620, ratio: "2:3", slot: "poster column, phone-height card" },
  banner: { width: 2400, height: 800, ratio: "3:1", slot: "banner strip" },
};
export const MOBILE_WIDTH = 390;
export const MOBILE_SCALE = 3;
export const MAX_ANNOTATIONS = 2;
export const MAX_CAPTION_CHARS = 30;
export const MIN_WORKFLOW_SHOTS = 3;
export const PASSING_GRADES = ["Great", "Usable"];
export const STRONG_VISUALS = ["board", "card-grid", "chart", "map", "diagram", "illustration", "media", "code", "canvas", "comparison", "flashcard"];
export const JOINERS = [/\s및\s/, /\s그리고\s/, /\sand\s/i, /\s&\s/];
export const PLACEHOLDERS = [/lorem/i, /ipsum/i, /placeholder/i, /\btodo\b/i, /\bfoo\b/i, /\btest\s*user\b/i, /test company/i, /asdf/i, /\(임시\)|임시 문구/];
export const MAX_PARTS = 4;
export const MIN_PART_WIDTH = 400;
export const MAX_ORIGIN_PARAGRAPHS = 4;
