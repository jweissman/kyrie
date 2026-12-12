import { describe, expect, it } from 'bun:test';
import { Channel } from '../../web/reader/channel';

// The page's channel (the owner, 4 December: the release at the root, gated on beta's readiness; /next/ following
// main): a game kept under /next/ is kept under names of its own, so that the release never reads it.
describe('the page\'s channel', () => {
  it('keeps the release\'s names at the root, and names of its own under /next/', () => {
    expect(Channel.named('kyrie.mono.v1', '/kyrie/')).toBe('kyrie.mono.v1');
    expect(Channel.named('kyrie.mono.v1', '/kyrie/index.html')).toBe('kyrie.mono.v1');
    expect(Channel.named('kyrie.mono.v1', '/kyrie/next/')).toBe('kyrie.mono.v1.next');
    expect(Channel.named('kyrie', '/kyrie/next/index.html')).toBe('kyrie.next');
  });
  it('keeps each world\'s games under its own name, the door\'s way into it', () => {
    expect(Channel.named('kyrie.mono.v1', '/kyrie/mono.html', '?campaign=data%2Fcampaigns%2Ftethys.campaign.json'))
      .toBe('kyrie.mono.v1.tethys');
    expect(Channel.named('kyrie.mono.v1', '/kyrie/next/mono.html', '?campaign=tethys')).toBe('kyrie.mono.v1.next.tethys');
    expect(Channel.named('kyrie.mono.v1', '/kyrie/mono.html', '?world=a1')).toBe('kyrie.mono.v1');
  });
});
