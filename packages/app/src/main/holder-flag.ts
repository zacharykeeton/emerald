// The argument that makes the app's exe the keep-awake holder (M9 fix 1262)
// rather than the window. In a file of its own with no imports, so boot.ts
// reads it without pulling anything of the window in.
export const KEEP_AWAKE_HOLDER_FLAG = '--emerald-keep-awake-holder';
