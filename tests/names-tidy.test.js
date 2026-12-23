import { describe, it, expect } from 'vitest'
import { bestFirstName, bestFullName, familyNameFor, tidyFamilyName, tidyName } from '../src/lib/names.js'
import { tidyNationality } from '../src/lib/nationality.js'

// Tidying what families type on the enrollment form. Made-up people only.
const all = (pairs, fn) => expect(Object.fromEntries(pairs.map(([a]) => [a, fn(a)]))).toEqual(Object.fromEntries(pairs))

describe('tidyName', () => {
  it('puts right all capitals, all small letters and stray spaces', () => {
    all([
      ['MINJUN BAEK', 'Minjun Baek'], ['oren tamir', 'Oren Tamir'], ['  shira   refael  tamir ', 'Shira Refael Tamir'], ['hANA Stone', 'Hana Stone'],
      ['ANNE - MARIE stone', 'Anne-Marie Stone'], ['jean-luc petit', 'Jean-Luc Petit'], ['ZOË MÜLLER', 'Zoë Müller'], ['tom stone,', 'Tom Stone'], ['anna (bella) STONE', 'Anna (Bella) Stone'], ['', ''],
    ], tidyName)
    expect(tidyName(null)).toBe('')
  })
  it('keeps Vietnamese names in their order, with their accents', () => {
    all([
      ['NGUYỄN THỊ BẢO NGỌC', 'Nguyễn Thị Bảo Ngọc'], ['trần đức anh', 'Trần Đức Anh'], ['ĐẶNG ÁNH DƯƠNG', 'Đặng Ánh Dương'], ['NGUYEN VAN AN', 'Nguyen Van An'],
      ['minh van tran', 'Minh Van Tran'], ['LÊ Minh Anh', 'Lê Minh Anh'], ['phạm do an', 'Phạm Do An'], ['ROSSI VAN ANH', 'Rossi Van Anh'], ['bird van ngoc', 'Bird Van Ngoc'],
    ], tidyName)
    // The same letters with the accents typed as separate marks.
    expect(tidyName('Nguyễn Thị Bảo Ngọc'.normalize('NFD'))).toBe('Nguyễn Thị Bảo Ngọc')
  })
  it('reads Korean and Chinese names, where da, do and di are part of a name', () => {
    all([['KIM DA EUN', 'Kim Da Eun'], ['park do yun', 'Park Do Yun'], ['SEO-YEON KANG', 'Seo-Yeon Kang'], ['NG WEI MING', 'Ng Wei Ming'],
      ['BAE DO HYUN', 'Bae Do Hyun'], ['ko da yeon', 'Ko Da Yeon'], ['Bae DO Hyun', 'Bae Do Hyun'], ['MOON DI AN', 'Moon Di An'], ['DA HYE RYU', 'Da Hye Ryu']], tidyName)
  })
  it('reads Hebrew names in Latin letters', () => {
    all([['ma\'ayan levi', 'Ma\'ayan Levi'], ['RO\'I BEN DAVID', 'Ro\'i Ben David'], ['noa bar-lev', 'Noa Bar-Lev'], ['TAMAR EL AD', 'Tamar El Ad']], tidyName)
  })
  it('knows Mc, O\', d\' and the small words of a family name', () => {
    all([
      ['MCDONALD', 'McDonald'], ['liam mcdonald', 'Liam McDonald'], ['Liam Mcdonald', 'Liam McDonald'], ['ROSE MACDONALD', 'Rose MacDonald'], ['zoe mack', 'Zoe Mack'], ['MACEY STONE', 'Macey Stone'],
      ['sean o\'brien', 'Sean O\'Brien'], ['SEAN O’BRIEN', 'Sean O’Brien'], ['jane d\'arcy', 'Jane d\'Arcy'], ['D\'ANGELO STONE', 'D\'Angelo Stone'],
      ['JAN VAN DER BERG', 'Jan van der Berg'], ['ana de la cruz', 'Ana de la Cruz'], ['Jean DE LA CRUZ', 'Jean de la Cruz'], ['MIA VAN DER LEE', 'Mia van der Lee'], ['JAN VAN DIJK', 'Jan van Dijk'], ['MARIA DOS SANTOS', 'Maria dos Santos'], ['ludwig von stein', 'Ludwig von Stein'], ['van morris', 'Van Morris'],
    ], tidyName)
  })
  it('keeps initials and II, III', () => {
    all([['TJ STONE', 'TJ Stone'], ['AJ Stone', 'AJ Stone'], ['j.k. stone', 'J.K. Stone'], ['anna m stone', 'Anna M Stone'], ['JOHN STONE III', 'John Stone III'], ['john stone jr', 'John Stone Jr'], ['TY STONE', 'Ty Stone']], tidyName)
  })
  it('leaves a name that is already right', () => {
    for (const n of ['Ronan McDonald', 'Jeanne d\'Arcy', 'DeShawn Stone', 'Nguyễn Thị Bảo Ngọc', 'Anna van der Berg', 'Minh van Tran', 'Elena García y López', 'LeBron Stone', 'MacKenzie Stone', 'Gaya Elka Paz', 'J. R. Stone', 'Jean-Luc de la Tour', 'O\'Neill', 'Ofir (Ofi) Tal', 'TJay Stone']) expect(tidyName(n)).toBe(n)
  })
  it('changes nothing the second time', () => {
    for (const n of ['JAN VAN DER BERG', 'jane d\'arcy', 'KIM DA EUN', 'ROSE MACDONALD', 'john stone iii', 'j.k. stone']) expect(tidyName(tidyName(n))).toBe(tidyName(n))
  })
})

describe('the name for the record', () => {
  it('adds the family name when the record has only the first', () => {
    expect(bestFullName('Ollie', 'ollie stone')).toBe('Ollie Stone')
    expect(bestFullName('Ngọc', 'Tran Thi Ngoc')).toBe('Tran Thi Ngọc')
    expect(bestFullName('', 'MINJUN BAEK')).toBe('Minjun Baek')
  })
  it('keeps the record\'s own spelling and order, and takes accents from the form', () => {
    expect(bestFullName('DeShawn Stone', 'DESHAWN STONE')).toBe('DeShawn Stone')
    expect(bestFullName('Tran Bao', 'TRẦN BẢO')).toBe('Trần Bảo')
    expect(bestFullName('Baek Minjun', 'Minjun Baek')).toBe('Baek Minjun')
  })
  it('never swaps in a different name', () => {
    expect(bestFullName('Ollie Stone', 'Ella Stone')).toBe('Ollie Stone')
  })
  it('gives the first name, not the whole name typed twice', () => {
    expect(bestFirstName('', 'MINJUN', 'MINJUN BAEK')).toBe('Minjun')
    expect(bestFirstName('', 'Minjun Baek', 'Minjun Baek')).toBe('Minjun')
    expect(bestFirstName('', '', 'Nguyễn Thị Bảo Ngọc')).toBe('Bảo Ngọc')
    expect(bestFirstName('Shira', 'shira refael', 'Shira Refael Tamir')).toBe('Shira')
  })
})

describe('the family\'s name', () => {
  const kid = (full_name, first_name, dob, nickname) => ({ full_name, first_name, dob, nickname })
  it('is both parents with their full names, or the one there is', () => {
    const kids = [kid('Ella Stone', 'Ella')]
    expect(familyNameFor(kids, [{ name: 'ROSA STONE', relation: 'Mother' }, { name: 'tom stone', relation: 'Father' }])).toBe('Rosa Stone & Tom Stone')
    expect(familyNameFor(kids, [{ name: 'Rosa Stone', relation: 'Mẹ' }, { name: '', relation: 'Bố' }])).toBe('Rosa Stone')
    expect(familyNameFor(kids, [{ name: 'Una Hill', relation: 'Aunt' }, { name: 'Tom Stone', relation: 'Father' }, { name: 'tom stone', relation: 'Father' }])).toBe('Tom Stone')
    expect(familyNameFor(kids, [{ name: 'Una Hill', relation: 'Aunt' }])).toBe('Una Hill')
  })
  it('takes a parent written two ways on two forms as one person', () => {
    const p = (name, relation, extra) => ({ name, relation, ...extra })
    expect(familyNameFor([], [p('Rosa Stone', 'Mother', { form: 1 }), p('Rosa Maria Stone', 'Mom', { form: 2 })])).toBe('Rosa Maria Stone')
    expect(familyNameFor([], [p('Rosa Stone', 'Mother', { form: 1 }), p('Tom Stone', 'Father', { form: 1 }), p('Rosa Maria Stone', 'Mother', { form: 2 })])).toBe('Rosa Maria Stone & Tom Stone')
    expect(familyNameFor([], [p('Rosie Stone', 'Mother', { form: 1, email: 'rosa@example.com' }), p('Rosa Bird', 'Mother', { form: 2, email: 'Rosa@example.com' })])).toBe('Rosie Stone')
    // A couple with one address between them are still two people.
    expect(familyNameFor([], [p('Rosa Stone', 'Mother', { form: 1, email: 'us@example.com' }), p('Tom Stone', 'Father', { form: 1, email: 'us@example.com' }), p('Tom Stone', 'Father', { form: 2, email: 'us@example.com' })])).toBe('Rosa Stone & Tom Stone')
    expect(familyNameFor([], [p('Rosa Stone', 'Parent', { form: 1, phone: '0900000001' }), p('Tom Bird', 'Parent', { form: 1, phone: '0900000001' })])).toBe('Rosa Stone & Tom Bird')
  })
  it('is the children\'s first names, the eldest first, when no parent is named', () => {
    expect(familyNameFor([kid('MINJUN BAEK', 'MINJUN')])).toBe('Minjun\'s family')
    expect(familyNameFor([kid('Ella Stone', 'Ella', '2021-01-02'), kid('Mia Stone', 'Mia', '2018-01-02')])).toBe('Mia & Ella\'s family')
    expect(familyNameFor([kid('Ann Stone', 'Ann', '1'), kid('Ben Stone', 'Ben', '2'), kid('Cleo Stone', 'Cleo', '3')])).toBe('Ann, Ben & Cleo\'s family')
    expect(familyNameFor([kid('Trần Thị Bảo Ngọc')])).toBe('Bảo Ngọc\'s family')
    expect(familyNameFor([])).toBe('')
  })
  it('replaces only a name made from a child', () => {
    const parents = [{ name: 'Rosa Stone', relation: 'Mother' }]
    expect(tidyFamilyName('ELLA\'s family', [kid('Ella Stone', 'Ella')], parents)).toBe('Rosa Stone')
    expect(tidyFamilyName('MINJUN\'s family', [kid('Minjun Baek', 'Minjun')])).toBe('Minjun\'s family')
    expect(tidyFamilyName('Rosa & Tom', [kid('Ella Stone', 'Ella')], parents)).toBe('Rosa & Tom')
    expect(tidyFamilyName('ROSA STONE', [kid('Ella Stone', 'Ella')])).toBe('Rosa Stone')
    expect(tidyFamilyName('', [kid('Ella Stone', 'Ella')], parents)).toBe('Rosa Stone')
  })
})

describe('tidyNationality', () => {
  it('makes a country, a slip or capitals into the nationality', () => {
    all([
      ['israel', 'Israeli'], ['Isreli', 'Israeli'], ['ISRAELI', 'Israeli'], ['Getmany', 'German'], ['REPUBLIC OF KOREA', 'Korean'], ['Việt Nam', 'Vietnamese'], ['viet nam', 'Vietnamese'],
      ['USA', 'American'], ['u.s.a.', 'American'], ['Mỹ', 'American'], ['Pháp', 'French'], ['England', 'British'], ['holland', 'Dutch'], ['Switzerland', 'Swiss'], ['new zealand', 'New Zealander'], ['', ''],
    ], tidyNationality)
  })
  it('keeps two nationalities, and a word it does not know', () => {
    all([['USA / france', 'American / French'], ['Israeli and german', 'Israeli / German'], ['Swiss-Italian', 'Swiss / Italian'], ['British Vietnamese', 'British / Vietnamese'], ['atlantis', 'Atlantis'], ['Usa, Atlantis', 'American / Atlantis']], tidyNationality)
  })
  it('leaves one country whose name has "and" in it', () => {
    all([['Trinidad and Tobago', 'Trinidad and Tobago'], ['TRINIDAD AND TOBAGO', 'Trinidad and Tobago'], ['antigua and barbuda', 'Antigua and Barbuda'], ['Bosnia and Herzegovina', 'Bosnian'], ['Isle of Man', 'Isle of Man']], tidyNationality)
  })
  it('does not mix up neighbours', () => {
    for (const n of ['Austrian', 'Australian', 'Iranian', 'Iraqi', 'Slovak', 'Slovenian', 'Korean', 'Indian', 'Irish', 'Swiss', 'Swedish']) expect(tidyNationality(n)).toBe(n)
  })
})
