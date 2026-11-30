// @layer core
// Which screen's Undo pill shows (pins ui 7, PN20): the newest host, except that a screen in front shows first, the newest of the fronts.
// A tab kept mounted under the walk screen can mount after it, and without this its pill drew in a tab nobody sees.
export const topPillHost = (hosts: readonly number[], fronts: readonly number[]): number => fronts[fronts.length - 1] ?? hosts[hosts.length - 1] ?? 0;
