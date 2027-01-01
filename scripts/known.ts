import type { Attr } from '../src/engine/attrs.ts';
// 기록으로는 드러나지 않는 것(속도, 몸싸움, 드리블 방식 등)을 직접 적은 추정값. 공식 수치가 아니다
const K: Record<string, Attr> = { pa: 'pace', ac: 'acceleration', dr: 'dribbling', st: 'strength', sm: 'stamina', wr: 'workRate', ps: 'passing', vi: 'vision', te: 'technique', ft: 'firstTouch', fi: 'finishing', ls: 'longShots', he: 'heading', ju: 'jumping', co: 'composure', cr: 'crossing', ag: 'agility', ba: 'balance', lt: 'longThrows', ld: 'leadership', fl: 'flair', tk: 'tackling', mk: 'marking', po: 'positioning', an: 'anticipation', br: 'bravery', ar: 'aggression', de: 'decisions', cn: 'concentration', ot: 'offTheBall', tw: 'teamwork', dt: 'determination', fk: 'freeKicks', pe: 'penalties', rf: 'reflexes', oo: 'oneOnOnes', ki: 'kicking', hd: 'handling', cm: 'command', ae: 'aerial', ru: 'rushing' };
const L = `
David Raya: ki18 ps15 co17 cm17 ae17 rf17 oo16
William Saliba: pa16 st18 tk18 co17 ps15 mk18 po17 an17 ju15
Gabriel Magalhães: he19 ju18 st18 br18 mk18 ar15 pa14 ps13
Declan Rice: sm19 wr19 st17 ps16 tk17 po17 an17 pa14 dr13 vi15 ld16 cr16 fk16 tw18
Martin Ødegaard: vi19 ps18 te18 ft18 dr16 wr17 pa12 st9 ld17 ls15 fl17 co16
Bukayo Saka: dr18 cr17 pa16 ac17 ag16 ba17 co16 te17 vi15 wr16 fi15
Eberechi Eze: dr18 te18 fl18 ls17 ft17 pa14 ac15 ba16 wr12 vi16
Viktor Gyökeres: st18 pa17 ac15 fi17 ot17 wr17 ft13 te13 he13 dr14 sm17
Martín Zubimendi: ps17 po17 an18 de18 co17 vi15 pa11 tk15 tw18
Bruno Guimarães: ps17 vi17 tk16 dr15 ar16 wr17 dt18 te16 pa11 sm17 ld17
Jurriën Timber: dr15 tk17 ag16 ba16 pa15 ac15 st14 he13 co15 ps15
Riccardo Calafiori: ps15 te15 st15 he15 dr14 pa14
Kai Havertz: he17 ju17 wr17 ot17 fi14 ft16 co14 pa14 st13
Mikel Merino: he17 ju16 ot15 wr17 st15 an16 pa10
Noni Madueke: pa17 ac17 dr17 ag16 fl16 cr12 de11
Ben White: ps15 cr14 sm16 pa13 st13
Myles Lewis-Skelly: st15 dr15 co15 pa14 ba16
Piero Hincapié: tk17 pa15 ar16 cr13
Ezri Konsa: pa15 tk17 po17 mk17 co15 he14
Alisson Becker: oo19 rf17 ps14 co18 ru17 cm16 ae16
Virgil van Dijk: he19 ju18 st19 po18 an18 co18 ps16 ld20 pa13 ac11 mk18 cn17
Florian Wirtz: vi19 te18 ps18 ft18 dr17 fl18 ag16 wr16 st9 pa14
Dominik Szoboszlai: ls18 fk18 sm19 wr19 ps16 pa16 st15 te16 cr16
Alexis Mac Allister: ps17 te16 an17 wr17 vi16 he12 pa11 de17 tk15
Ryan Gravenberch: dr16 te16 pa15 ft17 ps16 sm17 st15 tk15
Alexander Isak: fi18 dr16 pa17 ac16 co18 ft17 te16 ot17 he13 st12
Hugo Ekitike: dr16 pa17 fi16 ft16 te16 ot16 he14 st12
Cody Gakpo: fi16 ls15 dr15 pa15 st14 he14 cr13
Bradley Barcola: pa18 ac18 dr17 ag16 fi14 fl16
Jeremie Frimpong: pa19 ac19 dr16 sm17 ag17 st8 he5 cr14
Milos Kerkez: pa16 ac16 sm18 wr18 cr14 ar15
Federico Chiesa: pa15 dr16 fl15 dt17
Conor Bradley: sm17 pa16 tk15 dr14
Rio Ngumoha: pa17 ac18 dr17 fl17 ag17
Ronald Araújo: pa16 st19 he17 ju17 ps11 tk17
Joe Gomez: pa15 ag14 st15
John McGinn: st16 ba17 wr18 ar15 ls15 sm17 ld16 pa11
Emiliano Buendía: te16 vi16 dr15 ar14 pa11 ls15
Amadou Onana: st18 he17 ju17 tk16 pa14
Boubacar Kamara: tk16 po16 an16 ps15
Pau Torres: ps16 co16 pa13 st12
Leon Goretzka: st17 he15 ot15 ls15 pa13
Nicolas Jackson: pa17 ac17 ot16 st14 dr14 fi12 co10
Tammy Abraham: he15 fi14 ju15
Matty Cash: ls14 sm18 wr18 pa15 cr14
Aaron Wan-Bissaka: tk19 mk16 cr11 ps12 ag16
Alejandro Garnacho: pa17 ac17 dr16 fl17 de10 wr14
Victor Lindelöf: ps15 co15 pa11
Tyrone Mings: st18 he16 pa12
Ross Barkley: dr15 te15 ls15 pa11
Zion Suzuki: ki17 ae15 rf15
Alex Scott: dr16 ps15 ag15 wr16
Eli Junior Kroupi: fi17 co17 ls15 ft16 pa13
Evanilson: ot16 wr16 he14 fi14 ps14
Rayan: pa17 st16 dr16 ls15
Marcus Tavernier: cr16 ls15 sm17 wr17
Justin Kluivert: ls16 pa15 pe17 fi15
Tyler Adams: tk17 wr18 an17 sm17 po16
Igor Thiago: st17 he16 wr17 fi16 pe18 ot17 pa14 ju15
Caoimhín Kelleher: rf17 oo17 ki15 ps13
Michael Kayode: lt19 pa16 st15 tk15
Kevin Schade: pa19 ac17 ju16 he14 dr13 st14
Dango Ouattara: pa17 dr15 st14
Mikkel Damsgaard: vi16 te16 ag16 ps16 st8
Mathias Jensen: ps16 cr15 lt14
Nathan Collins: he16 st17 ju17 ps13
Kristoffer Ajer: st17 pa14 dr13
Bart Verbruggen: ps16 ki16 co16 rf16
Kaoru Mitoma: dr18 ag17 ac17 ba16 ft17 pa15 fl16
Yankuba Minteh: pa18 ac18 dr16 cr13
Ferdi Kadıoğlu: dr16 te16 ag16 ps15 pa14
Georginio Rutter: dr17 te16 fl17 st14
Lewis Dunk: ps16 he17 st17 pa8 ac7 co16 ld17
Pascal Groß: cr17 vi17 ps17 pa8 sm16 de17
Evan Ferguson: st16 fi14 he15 pa12
Mats Wieffer: tk15 wr17 st15
Jack Hinshelwood: ot15 he14 wr17
Luka Vušković: he19 ju18 st17
Danny Welbeck: an16 ft16 co15 pa13 he14 ps14
Moisés Caicedo: tk19 sm19 wr19 po17 an18 ps15 st16 pa13 ls13
Emiliano Martínez: cm18 co17 rf17 oo17 ld18 dt18 ae16
Cole Palmer: co18 pe19 te18 vi18 ft18 fl18 fi17 ps17 ls16 ot16 pa12 ac13 st10 ar9 fk16 dr17
Morgan Rogers: dr17 st17 pa16 ft16 te15 vi14 ls15 ba16
João Pedro: ft17 te17 fi16 co16 dr16 he14 vi15 pe16
Pedro Neto: pa18 ac18 dr16 cr16 ag16 fl15
Reece James: cr18 st17 fk17 ps16 pa14 te15 ld16
Estêvão: dr18 ac17 ag17 te17 fl18 ba16 pa16
Levi Colwill: ps16 co15 he15 st16 pa13
Malo Gusto: sm17 pa16 cr14 dr14
Wesley Fofana: pa16 tk16 st16 ar15
Jamie Gittens: dr17 pa17 ac18 fl16
Maxence Lacroix: pa17 st17 tk16 he16
Roméo Lavia: ps15 co15 ag15 tk15
Jordan Henderson: ld19 wr17 ps16 vi15 pa8
Gustavo Hamer: ls16 vi15 ps15 ar16 fk14
Haji Wright: pa16 st15 fi13
Jack Rudoni: cr15 wr16 he13
Taiwo Awoniyi: st18 pa14 he14
Dean Henderson: rf17 oo15 ki17 ld15
Adam Wharton: ps17 vi18 te16 co16 pa10 st10
Ismaïla Sarr: pa18 ac17 ot17 fi15 wr16 ju14
Jean-Philippe Mateta: st18 fi16 he15 pa15 ot17
Jørgen Strand Larsen: st16 he15 wr16
Yeremy Pino: dr16 ag16 pa15
Tyrick Mitchell: sm18 tk16 pa15
Jefferson Lerma: tk16 ar16 ls13 wr17
Ben Chilwell: cr15 pa12
Dwight McNeil: cr17 pa11 dr14
Jordan Pickford: ki18 rf18 ld16 pe12 oo16 ps13
Jack Grealish: dr18 ft18 te17 ba16 ag15 vi16 pa12 ls12 fl17 co16
Kiernan Dewsbury-Hall: wr18 sm18 ps16 cr15 ot15
James Garner: ps16 cr16 sm17 tk15 wr17
Jarrad Branthwaite: st17 pa15 he16 ju17 tk16
James Tarkowski: he18 ju16 br20 st18 pa8 ac8
Vitalii Mykolenko: mk15 pa13 wr16
Brennan Johnson: pa18 ac17 ot17 fi14 dr13
Jake O'Brien: he17 ju18 st17
Bernd Leno: rf17 oo16 ps13
Joachim Andersen: ps17 he16 vi14 pa9 st17
Alex Iwobi: ps16 vi16 dr16 sm17 st15
Sander Berge: st18 ps15 ba14 pa11 dr14
Antonee Robinson: pa18 sm19 cr15 tk15 wr18
Calvin Bassey: st18 pa15 ju16 dr13
Emile Smith Rowe: ft16 te15 ot15
Oscar Bobb: dr16 te16 ag17 ba16
Kevin: dr17 pa16 ac17 ls15 fl17
Rodrigo Muniz: he16 ju16 st16
Ryan Sessegnon: pa15 ot14
Harry Wilson: fk17 ls17 cr16 fi15 te15 pa12
Dominic Calvert-Lewin: he18 ju18 st16 fi14 pa14
Anton Stach: fk17 ls16 st15 tk15
Joe Rodon: st17 he15 pa13
Ethan Ampadu: lt16 ld16 wr17 tk15
James Trafford: rf16 ps13 oo15
Brenden Aaronson: wr19 sm18 ag16 st7
Noah Okafor: pa16 dr16 fl15
Daniel James: pa19 ac18 wr18 fi10
Ao Tanaka: ps16 te15 co15
Lukas Nmecha: st16 fi13
Erling Haaland: fi20 ot20 pa19 ac16 st19 he17 ju17 co18 an19 pe17 dr12 ps11 te13 cr8 vi11 wr14 dt18
Gianluigi Donnarumma: rf19 oo19 ae18 cm17 ki12 ps9
Rúben Dias: st18 po18 mk18 ld18 he16 pa12 ps16 br18 cn18
Rayan Cherki: te19 dr18 vi19 ft18 fl20 ps17 ba16 pa12 wr10 cr17
Enzo Fernández: ps18 vi17 ls16 te16 ot15 pa10 wr16
Antoine Semenyo: st17 pa17 dr16 ls17 fi16 ju15 lt15 ac16
Elliot Anderson: tk17 wr18 sm18 dr16 ps16 st15 ar15
Jérémy Doku: dr20 ac20 pa18 ag18 ba18 fl18 fi11 st12
Marc Guéhi: co16 ps16 tk17 po17 st16 ld17 pa14 he14
Matheus Nunes: pa17 dr15 sm17 st15 ps14
Phil Foden: te18 ft18 ls16 dr17 fi16 ag17 ba17 vi17 st8 pa14
Joško Gvardiol: st18 pa16 dr15 ps16 tk17 he15 ls13
Nico O'Reilly: st15 he15 ot15 te15 ps15
Iliman Ndiaye: dr18 te16 ag16 ba16 pe16 wr16
Abdukodir Khusanov: pa19 ac17 st17 ar15 tk16
Rayan Aït-Nouri: dr17 ag16 cr14 te15
Mateo Kovačić: dr17 ps16 ba16 co16 ls11 pa12
Rico Lewis: ps15 te15 ag16 ba16 st7
Bruno Fernandes: vi20 ps18 pe18 cr17 ls17 sm19 wr18 fk17 te17 ld18 fl17 pa11 st10 dr14
Matheus Cunha: dr17 te17 fl18 ls17 st14 pa15 wr17 fi15
Bryan Mbeumo: pa16 cr16 fi16 wr18 sm17 ot16 dr15 pe17 ac16 st14
Senne Lammens: ae17 rf16 cm15 oo16
Marcus Rashford: pa18 ac17 dr16 ls17 fk17 fi15 wr10 ld11 st13
Benjamin Šeško: pa18 ju18 he16 st16 ls15 fi15 dr12
Lisandro Martínez: ps17 ar18 br19 tk17 ju11 he11 st14 pa12 dt18
Youri Tielemans: ps17 ls16 vi17 te16 pa9 co16
Carlos Baleba: st17 pa15 tk16 dr15 sm16
Kobbie Mainoo: co16 dr16 ft16 ag15 te15 pa12
Amad Diallo: dr17 ag17 ba16 te16 ac17 st8 wr16
Diogo Dalot: sm18 cr14 wr17 pa15
Harry Maguire: he20 ju16 st18 pa7 ac6 ps14 br18
Matthijs de Ligt: st18 he17 pa11 mk16 ld16
Leny Yoro: pa16 an15 tk15 st13
Mason Mount: wr18 sm16 te15 ls14
Noussair Mazraoui: te15 dr15 ps15
Patrick Dorgu: pa17 st15 sm17
Luke Shaw: cr16 ps15 st15 pa12
Manuel Ugarte: tk18 ar16 wr18 ps12 vi10
Joshua Zirkzee: ft17 te16 vi14 st15 pa10
Joelinton: st19 wr18 ar18 br17 he14 tk16 ju15 pa13
Harvey Barnes: pa16 fi16 ls15 dr15 ac16
Yoane Wissa: fi16 ot17 ac15 ag15 pa14 ju13
Malick Thiaw: pa15 he17 st17 tk16
Nick Pope: ae17 ru18 rf17 ps8 ki11 oo17
Tino Livramento: pa17 dr15 ac16 sm16
Lewis Hall: cr15 dr14 ps15 fk14
Jacob Murphy: cr17 pa15 wr16
Sven Botman: st17 po16 pa10 ps15
Anthony Elanga: pa19 ac18 fi13 dr14
Dan Burn: ju17 he18 st18 pa8 ac7 br18
Fabian Schär: ps16 ls15 pa9 vi14 te13
Joe Willock: pa15 dr15 sm16
Lewis Miley: ps15 wr16 sm16
Morgan Gibbs-White: vi18 ps16 fl17 ls15 wr17 sm17 dr15 te16 ld16 pa13
Daniel Muñoz: sm19 wr19 ot16 he13 pa15 br16 cr14
Murillo: ps16 dr15 st18 tk17 pa14 ar15
Nikola Milenković: he19 ju18 st18 mk17 pa11
Ola Aina: st16 dr15 pa15 tk16 lt14
Ibrahim Sangaré: st18 tk16 ls14 ju15
Matz Sels: rf17 oo16 ki12 cm15
Neco Williams: sm17 pa15 ls14 cr14 lt15
Callum Hudson-Odoi: dr17 ls16 pa15 te15
Chris Wood: he18 fi17 pe17 st17 ot17 pa8 ac7 co16
Dan Ndoye: pa17 ac17 wr17 cr12
Igor Jesus: st16 he16 wr17
Liam Delap: st18 pa16 ar16 dr13
Robin Roefs: rf17 oo17 ae15
Granit Xhaka: ps18 ld18 ls16 vi16 pa7 ac7 ar15 po16 de18 te15
Enzo Le Fée: te16 vi16 ps16 fl15 st8
Noah Sadiki: sm19 wr18 tk16 pa14
Habib Diarra: sm17 pa15 ot14 wr17
Brian Brobbey: st19 ba16 pa15 he13
Nordi Mukiele: st17 pa15 lt15 tk16
Omar Alderete: he16 ar17 st16 ls12
Trai Hume: tk16 wr17 ar15
Sandro Tonali: sm19 wr19 tk17 ps16 pa15 an16 ar16 lt13
Omar Marmoush: pa17 ac17 ls17 fk17 dr16 fi16
Micky van de Ven: pa20 ac18 tk16 dr14 st16 ps13
Marcos Senesi: ps17 vi15 tk16 ar15 pa12
Jan Paul van Hecke: ps16 tk16 dr14 st16
Richarlison: he17 ju16 ar17 fi14 wr17 br17
Mateus Fernandes: dr16 wr17 sm17 ps15 ag15
Mohammed Kudus: dr18 st17 ba18 ls16 pa15 ac16 fl17
Xavi Simons: dr17 te17 fl17 vi16 ag17 ls16 ba16 st8
Dominic Solanke: wr18 he14 ot16 ft15 st15 pa14 fi15
Pedro Porro: cr18 ps16 ls17 fk16 te15 vi16 tk13
Rodrigo Bentancur: ps15 an16 tk15 he13 pa11
Conor Gallagher: wr20 sm19 ar16 tk15 ps13
James Maddison: vi18 fk17 ls16 te17 ps17 fl17 pa10 st8
Sávio: dr17 ac17 pa16 ag17 fl16 fi11
Andy Robertson: cr17 sm17 wr18 dt18 pa13 ld17
Destiny Udogie: pa16 st16 sm16 dr14
Archie Gray: ps15 de14 sm16
Lucas Bergvall: dr15 te15 wr16
Mathys Tel: pa16 ls15 dr15
Exequiel Palacios: ps16 tk16 wr17
Julio Enciso: ls17 dr16 te16 fl17 fk15
Daizen Maeda: pa19 ac18 wr20 sm20 st9
Leif Davis: cr17 fk15 sm17 pa15
Abdul Fatawu: pa17 dr16 ls15
Jaden Philogene: dr16 pa15 ls15
Jack Clarke: dr16 cr13 pa14
Marcelino Núñez: fk17 ps15 ls15 cr15
Hidemasa Morita: ps15 wr17 de16
Oli McBurnie: st17 he16 ju15 pa8
Matt Crooks: he15 st16 ju15
Ryan Giles: cr17 pa15
John Egan: he15 br16 pa8
Sorba Thomas: cr17 pa15 sm16
Femi Azeez: pa16 dr15`;
export const KNOWN: Record<string, Partial<Record<Attr, number>>> = Object.fromEntries(L.trim().split('\n').map((l) => { const i = l.indexOf(': '); return [l.slice(0, i), Object.fromEntries(l.slice(i + 2).split(' ').map((w) => { const k = K[w.slice(0, 2)]; if (!k) throw new Error('모르는 약자 ' + w); return [k, Number(w.slice(2))]; }))]; }));
/**
 * 공개 기사에 실린 FM27의 현재 능력과 잠재력(1~200). 우리 척도와 같아서 그대로 기준점으로 쓴다
 * https://allthings.how/fm27-best-players/ (27.2.1 기준, 2026-12-28)
 */
export const FM: Record<string, [number, number]> = { 'Erling Haaland': [187, 195], 'Declan Rice': [182, 184], 'Bukayo Saka': [180, 188], 'Bruno Fernandes': [178, 178], 'Virgil van Dijk': [177, 185], 'William Saliba': [176, 184], 'Martin Ødegaard': [174, 180], 'Gabriel Magalhães': [174, 176], 'Reece James': [173, 173], 'Alisson Becker': [172, 182], 'Cole Palmer': [172, 173], 'Enzo Fernández': [171, 174], 'David Raya': [170, 170], 'Jérémy Doku': [170, 180], 'Bruno Guimarães': [169, 170], 'Alexander Isak': [169, 180], 'Moisés Caicedo': [168, 185], 'Rúben Dias': [168, 177], 'Florian Wirtz': [166, 185], 'Ayyoub Bouaddi': [143, 180], 'Jérémy Jacquet': [143, 182] };
/** 같은 기사의 상위 40명 표에 없는 프리미어리그 선수는 이 값을 넘지 않는다 */
export const FM_REST = 167;
/**
 * 공개 기사에 실린 FC 27 세부 능력: 필드는 속도/슛/패스/드리블/수비/몸싸움, 골키퍼는 다이빙/핸들링/킥/반사신경/속도/위치
 * https://allthings.how/ea-fc-27-premier-league-ratings-haaland-leads-at-91/
 */
export const FC: Record<string, number[]> = { 'Erling Haaland': [87, 92, 71, 80, 47, 89], 'Bruno Fernandes': [67, 85, 92, 85, 68, 75], 'Gabriel Magalhães': [64, 44, 64, 66, 91, 84], 'William Saliba': [77, 41, 68, 73, 90, 82], 'Declan Rice': [72, 75, 86, 81, 85, 84], 'Virgil van Dijk': [70, 60, 72, 70, 89, 85], 'Rúben Dias': [58, 44, 69, 69, 87, 83], 'Bukayo Saka': [79, 82, 85, 87, 60, 73], 'Dominik Szoboszlai': [82, 83, 86, 84, 74, 77], 'Alexander Isak': [81, 87, 72, 82, 39, 72], 'Martin Ødegaard': [65, 78, 88, 87, 66, 63], 'Bruno Guimarães': [59, 75, 85, 84, 80, 80], 'Viktor Gyökeres': [81, 87, 72, 78, 44, 87], 'Florian Wirtz': [77, 79, 86, 88, 54, 61], 'Enzo Fernández': [68, 78, 86, 83, 74, 76], 'Rayan Cherki': [74, 79, 85, 91, 41, 67], 'Moisés Caicedo': [69, 68, 77, 81, 84, 82], 'Granit Xhaka': [45, 75, 85, 74, 78, 81], 'Sandro Tonali': [79, 74, 82, 80, 81, 84], 'Youri Tielemans': [53, 79, 85, 80, 76, 70], 'Antoine Semenyo': [82, 85, 79, 84, 46, 80], 'Cole Palmer': [75, 83, 85, 85, 50, 64], 'Gianluigi Donnarumma': [90, 83, 72, 90, 46, 88], 'David Raya': [87, 86, 88, 88, 58, 86], 'Alisson Becker': [85, 87, 82, 86, 50, 86], 'Jordan Pickford': [84, 80, 89, 87, 57, 82], 'Emiliano Martínez': [83, 81, 82, 85, 50, 85] };
/**
 * 기사에서 따로 확인한 FC 27 항목 하나씩: 속도, 페널티, 프리킥
 * liverpool.com/liverpool-fc-news/features/liverpool-two-players-joint-fastest-34670019, thefoxdaily.com (페널티 상위 30), allthings.how/ea-fc-27-best-free-kick-takers-ranked-by-free-kick-accuracy
 */
export const FC_ONE: Record<string, Partial<Record<'pace' | 'penalties' | 'freeKicks', number>>> = { 'Jeremie Frimpong': { pace: 94 }, 'Víctor Muñoz': { pace: 94 }, 'Anthony Elanga': { pace: 94 }, 'Jean-Mattéo Bahoya': { pace: 94 }, 'Yankuba Minteh': { pace: 93 }, 'Bradley Barcola': { pace: 92 }, 'Marcus Rashford': { pace: 92 }, 'Jamie Gittens': { pace: 92 }, 'Bruno Fernandes': { penalties: 91, freeKicks: 86 }, 'Cole Palmer': { penalties: 90 }, 'Dominik Szoboszlai': { freeKicks: 89 }, 'James Maddison': { freeKicks: 86 } };
/** 몸값이 실력을 덜 담거나 더 담은 선수의 현재 능력 조정(추정) */
export const CA_FIX: Record<string, number> = { 'Joško Gvardiol': 3, 'Emiliano Martínez': -5, 'Martín Zubimendi': -4, 'Eberechi Eze': -4, 'Alexis Mac Allister': -4, 'Viktor Gyökeres': -3, 'Matheus Cunha': -4, 'Bryan Mbeumo': -3, 'Dean Henderson': -4, 'Caoimhín Kelleher': -3, 'Robin Roefs': -3, 'Youri Tielemans': 4, 'Matheus Nunes': -5, 'Morgan Rogers': -4, 'Senne Lammens': -5, 'Bart Verbruggen': -6, 'Đorđe Petrović': -4, 'Micky van de Ven': 4, 'Xavi Simons': 4, 'Mohammed Kudus': 4, 'James Maddison': 5, 'Pedro Porro': 4, 'Kaoru Mitoma': 4, 'Estêvão': 3, 'Granit Xhaka': 6, 'Mateo Kovačić': 3, 'Matthijs de Ligt': 5, 'Lisandro Martínez': 2, 'Pascal Groß': 3, 'Fabian Schär': 3, 'Adam Wharton': -2, 'Marcos Senesi': -3, 'Alex Scott': -4, 'Anton Stach': 3 };
