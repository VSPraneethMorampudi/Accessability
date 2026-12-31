export { MODULES, loadSpeaker, loadPageStructure, loadReader } from './registry';
export type { Readable } from './modules/reader-view';
export { CONTROLS, GROUPS, CONFLICTS } from './meta';
export type { ControlMeta, Group } from './meta';
export type { Picked, Speaker, SpeakerState } from './read-aloud/speaker';
export type { PageStructure, StructureItem } from './modules/page-structure';
export { classModule, setClasses } from './class-module';
