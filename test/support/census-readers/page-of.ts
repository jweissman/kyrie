import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PlaySession } from '../../../src/session/play-session';
import { MapMenu } from '../../../web/reader/map-menu';
import { type AppState, ReaderApp } from '../../../web/reader/reader-app';
import { Stage } from '../../../web/reader/stage/stage';
import { Glanced } from '../glanced';

// The page's application, standing on a session's frame, for what a view of it draws.
export class PageOf {
  static app(session: PlaySession, extra: Partial<AppState> = {}): ReaderApp {
    const a = Object.create(ReaderApp.prototype) as ReaderApp & { props: unknown; state: AppState };
    a.props = { query: new URLSearchParams() };
    a.state = { phase: 'play', options: { size: 'usual', rolls: 'shown', render: 'painted' }, campaign: '', seed: '',
      party: [], editing: -1, view: 'here', cursor: 0, open: [], attention: { kind: 'place' }, talk: [], asked: [],
      member: '', stage: '', error: '', help: false, frame: Glanced.of(session).frame(), ...extra } as AppState;
    return a;
  }
  // The rows that say "Open the world map", in the place and in each of its lenses, the most of any.
  static maps(session: PlaySession): number {
    const lenses = [{}, { exploring: 'go' as const }, { exploring: 'look' as const }, { talking: true }];
    return Math.max(...lenses.map(extra => {
      const html = renderToStaticMarkup(createElement(Stage.View, { app: this.app(session, extra) }));
      return [...html.matchAll(/<(button|a)\b[^>]*>([\s\S]*?)<\/\1>/g)]
        .filter(m => /^Open the world map/.test(m[2]!.replace(/<[^>]+>/g, '').trim())).length;
    }));
  }
  // The rows of the map's menu drawn in gold.
  static golds(session: PlaySession): string[] {
    const app = this.app(session, { view: 'map' } as Partial<AppState>), screen = app.state.frame!.screen;
    const html = renderToStaticMarkup(createElement(MapMenu.View, { app, screen, put: () => undefined }));
    return [...html.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)].filter(m => m[0].includes('--tone-gold'))
      .map(m => m[1]!.replace(/<[^>]+>/g, '').trim());
  }
}
