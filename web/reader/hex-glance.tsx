import { useMemo, useState } from 'react';
import type { AsideHex } from '../../src/creation/party-aside';
import type { RegionChart } from '../../src/presentation/screen-types';
import { Typography } from '../../src/presentation/typography';
import { BoardField } from './board-field';
import { BoardModel } from './board/board-model';
import { Guidance } from './guidance';
import type { ReaderApp } from './reader-app';
import { ZxHex } from './spectrum/zx-hex';
import { Act } from './stage/act';

// The hex the company is in, at a glance in the party's aside (OR-11253, OR-9204; the owner, 16 December: "the hex view
// map (one hex zoomed in) should 'just' be the zoomed-in view of the current world map"): the world map's own board
// framed on the one hex, with the places and ways the engine has in it (HexView), the company's portrait over where it
// is and the pennant where the aim lies. An instrument and no lens (DR-409): it is looked at, a touch on a place says
// its name, nothing on it goes anywhere, and the page's rows are as they were. Its name under it opens the map of the
// land, once that is had. The Spectrum draws it its own way (ZxHex); a browser that cannot draw the board has the
// engine's line in its place.
export class HexGlance {
  // words: how the page's dress draws words; told: whether the dress is the Spectrum, whose own the drawing is.
  // region: the land it is framed on.
  static View({ app, hex, region, words, told }: { app: ReaderApp; hex: AsideHex; region?: RegionChart;
    words: (s: string) => string; told: boolean }) {
    const face = app.state.frame!.screen.party[0]?.face?.medium;
    if (told || !region?.land) {
      return <figure className="aside-hex told" data-hex={hex.drawn.id}><HexGlance.Name app={app} hex={hex} words={words} />
        {told ? <ZxHex.View key={hex.drawn.id} hex={hex} words={words} />
          : <p className="aside-hex-said">{words(hex.said)}</p>}</figure>;
    }
    return <HexGlance.Land key={hex.drawn.id} app={app} hex={hex} region={region} face={face} />;
  }
  // Its room kept as the aside opens, until the engine has laid it (HexHeld), so that nothing under it moves.
  // mapped: with the line under its name that opens the map, where the company has it (OR-12274).
  static Awaited({ told, mapped }: { told: boolean; mapped: boolean }) {
    return <figure className={`aside-hex awaited${told ? ' told' : ''}${mapped ? ' mapped' : ''}`} aria-hidden="true" />;
  }
  private static Name({ app, hex, words }: { app: ReaderApp; hex: AsideHex; words: (s: string) => string }) {
    const name = <span className="aside-hex-name">{words(hex.name)}</span>;
    return <figcaption>{hex.opens ? <Act.View choice={hex.opens} draw={Act.draw(app)} variant="glyph" className="aside-map"
      said={`${Typography.plain(hex.name)}. ${hex.opens.label}`}>{name}
      <span className="aside-map-of">{words(hex.opens.label)}</span></Act.View> : name}</figcaption>;
  }
  static Land({ app, hex, region, face }: { app: ReaderApp; hex: AsideHex; region: RegionChart; face?: string }) {
    const [chosen, choose] = useState<string>(), drawn = JSON.stringify(hex.drawn);
    const land = useMemo(() => BoardField.near(region, hex.drawn, face), [region, drawn, face]);
    const same = BoardModel.of(land).shape, aim = hex.drawn.places.find(p => p.aim)?.id;
    const { host, ready, able } = BoardField.useKept({ land, same,
      choose: id => choose(was => was === id ? undefined : id),
      at: { chosen, bound: aim, courses: { aimed: Guidance.shown(app) } } });
    return <figure className="aside-hex" data-hex={hex.drawn.id}>
      {able ? <div className="field-land board near" ref={host} data-board={ready ? 'ready' : 'loading'}
        role="img" aria-label={hex.said} />
        : <p className="aside-hex-said">{Typography.curl(hex.said)}</p>}
      <HexGlance.Name app={app} hex={hex} words={Typography.curl.bind(Typography)} />
    </figure>;
  }
}
