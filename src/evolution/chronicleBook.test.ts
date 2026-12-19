import {describe,expect,it} from 'vitest';
import {advanceWorld,createWorld} from './engine';
import {chronicleBook} from './ChronicleTimeline';

describe('the Chronicle as a book',()=>{
  it('holds every chapter, oldest first, with text made safe',()=>{
    const world=advanceWorld(createWorld({seed:9,size:'small',genetics:true,storyteller:true}),50);
    world.chronicle![0]={...world.chronicle![0],title:'Fire <b>& Ice</b>'};
    const book=chronicleBook(world);
    expect(book.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(book.indexOf('Chapter I<')).toBeLessThan(book.indexOf('Chapter II<'));
    expect(book).toContain('Fire &lt;b&gt;&amp; Ice&lt;/b&gt;');
    expect(book).not.toContain('<b>&');
  });
});
