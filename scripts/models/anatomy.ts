import { Bones } from '../../web/arenas/figure/bones';
import { Plate } from './plate';
import type { Sitter, Study } from './sitter';

interface Measure { crown: number; chin: number; sole: number; heads: number }

export class Anatomy {
  // Use the bare scalp, the lower edge of the projecting chin and the bottom of the feet.
  // The rear of the jaw runs into the throat, a little below the chin.
  static measure({ points, head }: Study): Measure {
    const skull = points.filter(p => p.bone === head);
    const crown = Math.max(...skull.map(p => p.at[2]));
    const sole = Math.min(...points.filter(Boolean).map(p => p.at[2]));
    const front = Math.max(...skull.map(p => p.at[0]));
    const chin = Math.min(...skull.filter(p => p.at[0] > front * 0.55).map(p => p.at[2]));
    return { crown, sole, chin, heads: (crown - sole) / (crown - chin) };
  }

  static show(sitter: Sitter, name: string): void {
    const panel = document.getElementById('anatomy')!, link = document.getElementById('measure')!;
    panel.hidden = link.hidden = !sitter.look.adult;
    if (panel.hidden) { return; }
    const old = sitter.neutral(true, true), body = sitter.neutral(true), dressed = sitter.neutral();
    const before = this.measure(old), now = this.measure(body);
    document.getElementById('subject')!.textContent = name + ' · ' + now.heads.toFixed(2) + ' heads';
    link.textContent = 'Proportions · ' + now.heads.toFixed(2) + ' heads ↓';
    document.getElementById('plates')!.replaceChildren(
      this.plate('Earlier · ' + before.heads.toFixed(2), old, before),
      this.plate('Current · ' + now.heads.toFixed(2), body, now),
      this.plate('Side', body, now, true), this.plate('Dressed', dressed, now),
      this.plate('Dressed side', dressed, now, true));
    const { arms, legs } = Bones.still, { shoulder, elbow, hand } = arms[0], { top, knee, ankle } = legs[0];
    const stops = { Chin: now.chin, Shoulder: shoulder[2], Elbow: elbow[2],
      Wrist: hand[2], Hip: top[2], Knee: knee[2], Ankle: ankle[2] };
    const marks = Object.entries(stops).map(([label, height]) => {
      const cell = document.createElement('div'), value = document.createElement('strong');
      value.textContent = ((now.crown - height) / (now.crown - now.chin)).toFixed(2);
      cell.append(label, value);
      return cell;
    });
    document.getElementById('landmarks')!.replaceChildren(...marks);
  }

  private static plate(title: string, study: Study, ruler: Measure, side = false): HTMLElement {
    const pane = document.createElement('figure'), caption = document.createElement('figcaption');
    const canvas = document.createElement('canvas'), w = 440, h = 920;
    caption.textContent = title;
    pane.append(canvas, caption);
    Plate.paint(canvas, study, { mode: 'Clay', yaw: side ? Math.PI / 2 : 0, pitch: 0, zoom: 1,
      focus: 'whole', ruler }, [w, h]);
    const ctx = canvas.getContext('2d')!;
    ctx.font = '21px system-ui';
    ctx.fillStyle = '#c4d1cf';
    for (let i = 0; i <= 8; i++) {
      const y = h * (0.07 + 0.86 * i / 8);
      ctx.fillText(String(i), 10, y + 7);
      ctx.strokeStyle = i % 4 ? '#d6e2df45' : '#d6e2df99';
      ctx.beginPath();
      ctx.moveTo(36, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    const chin = h * (0.07 + 0.86 / ruler.heads);
    ctx.fillStyle = '#ffd08a';
    ctx.fillRect(35, chin - 1.5, w * 0.34, 3);
    ctx.fillRect(w * 0.66, chin - 1.5, w * 0.34, 3);
    return pane;
  }
}
