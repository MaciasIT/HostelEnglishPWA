import { describe, expect, it } from 'vitest';
import { compareSpoken } from './compareSpoken';

const missed = (target: string, heard: string, lang: 'en' | 'eu' = 'en') =>
  compareSpoken(target, heard, lang).filter((w) => w.status === 'missed').map((w) => w.text);

describe('compareSpoken', () => {
  it('ignora mayúsculas y signos', () => {
    expect(missed('Hello, how are you?', 'hello how are you')).toEqual([]);
  });

  it('señala solo las palabras que faltan o se han entendido mal', () => {
    expect(missed('Would you like more water?', 'would you like more what')).toEqual(['water?']);
    expect(missed('Clean the oven', 'clean oven')).toEqual(['the']);
  });

  it('respeta el orden y las repeticiones', () => {
    expect(missed('more and more', 'more')).toHaveLength(2);
  });

  it.each([
    ["I'm calling", 'I am calling'],
    ["We don't have any", 'we do not have any'],
    ['We’ve been waiting', "we've been waiting"],
    ["I can't", 'I cannot'],
    ['Room 305.', 'room three zero five'],
    ['In 20 minutes', 'in twenty minutes'],
    ['twenty five', '25'],
    ['What colour?', 'what color'],
  ])('da por buena otra forma de escribir lo mismo: %s', (target, heard) => {
    expect(missed(target, heard)).toEqual([]);
  });

  it('no comprueba los huecos ni los signos sueltos', () => {
    const words = compareSpoken('My name is [full name]. / Hi', 'my name is Ana hi', 'en');
    expect(words.filter((w) => w.status === 'free').map((w) => w.text)).toEqual(['[full name].', '/']);
    expect(words.some((w) => w.status === 'missed')).toBe(false);
  });

  it('funciona en euskera', () => {
    expect(missed('Egun on, zer nahi duzu?', 'egun on zer duzu', 'eu')).toEqual(['nahi']);
  });

  it('sin texto reconocido no da ninguna palabra por entendida', () => {
    expect(missed('Good morning', '')).toEqual(['Good', 'morning']);
  });
});
