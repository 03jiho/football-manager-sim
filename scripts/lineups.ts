/**
 * 베스트 11: 2026-27 프리미어리그 1~18라운드 공식 라인업(premierleague.com 경기 자료)에서 뽑았다.
 * 뛸 수 있던 경기(선발이거나 벤치) 가운데 선발로 나온 비율을 자리마다 견주고, 최근 경기에 무게를 더 둔다.
 * 시즌 중에 주전이나 자리가 바뀐 팀은 최근 10경기를 따른다(시티 중원, 첼시 2선, 헐 왼쪽, 풀럼 오른쪽 풀백, 에버턴 중원).
 * 부상, 출전 정지로 빠진 기간은 세지 않으므로 지금 다친 선수도 들어간다. 비슷하면 둘 다 뛸 수 있던 최근 경기를 본다.
 * 순서는 managers.ts의 기본 대형 자리 순서(왼쪽부터)다. 그대로 앉히므로 순서를 바꾸면 자리도 바뀐다.
 * 세트피스 담당은 2026-12-14 https://www.fantasyfootballhub.co.uk/articles/premier-league-set-piece-takers, 주장은 같은 공식 라인업에서 완장을 찬 순서.
 * 이름은 선수단 이름의 뒷부분이나 표시 이름으로 찾는다. [주장, 페널티킥, 프리킥, 코너킥, 선발 11명]
 */
export const LINEUPS: Record<string, [string, string, string, string, string]> = {
  ars: ['Ødegaard', 'Saka, Gyökeres, Ødegaard, Havertz', 'Rice, Ødegaard, Eze, Saka', 'Rice, Ødegaard, Saka', 'David Raya, Riccardo Calafiori, Gabriel Magalhães, William Saliba, Jurriën Timber, Bruno Guimarães, Declan Rice, Christos Tzolis, Martin Ødegaard, Bukayo Saka, Kai Havertz'],
  liv: ['van Dijk, Szoboszlai, Mac Allister', 'Isak, Szoboszlai, Gakpo, Mac Allister', 'Szoboszlai, Mac Allister', 'Szoboszlai, Wirtz, Gakpo', 'Alisson Becker, Milos Kerkez, Virgil van Dijk, Jérémy Jacquet, Ronald Araújo, Alexis Mac Allister, Dominik Szoboszlai, Bradley Barcola, Florian Wirtz, Cody Gakpo, Alexander Isak'],
  avl: ['McGinn', 'Buendía, Barkley, McGinn, Jackson', 'Buendía, Manzambi', 'McGinn, Buendía, Mbaye', 'Zion Suzuki, Ian Maatsen, Pau Torres, Victor Lindelöf, Matty Cash, João Gomes, Boubacar Kamara, Johan Manzambi, John McGinn, Alysson, Nicolas Jackson'],
  bou: ['Smith', 'Kroupi, Kluivert, Tavernier', 'Tavernier, Adli, Scott', 'Tavernier, Kluivert, Scott, Cook, Brooks', 'Đorđe Petrović, Adrien Truffert, António Silva, James Hill, Adam Smith, Alex Scott, Tyler Adams, Marcus Tavernier, Justin Kluivert, Rayan, Evanilson'],
  bre: ['Collins, Janelt', 'Thiago, Schade, Jensen', 'Jensen, Lewis-Potter', 'Damsgaard, Janelt, Lewis-Potter', 'Caoimhín Kelleher, Keane Lewis-Potter, Sepp van den Berg, Kristoffer Ajer, Michael Kayode, Vitaly Janelt, Mamadou Sangaré, Jaidon Anthony, Mikkel Damsgaard, Dango Ouattara, Igor Thiago'],
  bha: ['Dunk, Groß', 'Groß, O\'Riley', 'Groß, Ayari, Dunk', 'Groß, De Cuyper', 'Bart Verbruggen, Olivier Boscagli, Lewis Dunk, Luka Vušković, Ferdi Kadıoğlu, Chema Andrés, Pascal Groß, Maxim De Cuyper, Jack Hinshelwood, Diego Gómez, Charalampos Kostoulas'],
  che: ['James, Caicedo', 'Palmer', 'James, Rogers, Palmer, Henderson', 'James, Neto, Henderson, Gusto, Estêvão, Rogers', 'Emiliano Martínez, Pep Chavarría, Levi Colwill, Maxence Lacroix, Malo Gusto, Roméo Lavia, Moisés Caicedo, Pedro Neto, Morgan Rogers, Cole Palmer, João Pedro'],
  cov: ['Grimes, Thomas', 'Wright, Rudoni, Torp', 'Rudoni, Torp', 'Grimes, Rudoni, Tchaouna, Hamer', 'Carl Rushworth, Stephen Mfuni, Ethan Pinnock, Bobby Thomas, Milan van Ewijk, Matt Grimes, Victor Torp, Yann Gboho, Jack Rudoni, Tatsuhiro Sakamoto, Taiwo Awoniyi'],
  cry: ['Henderson, Wharton', 'Mateta, Sarr, Strand Larsen, Nketiah', 'Pino', 'Wharton, Pino, Kamada, McNeil, Osorio', 'Dean Henderson, Jaydee Canvot, Axel Disasi, Chris Richards, Tyrick Mitchell, Daichi Kamada, Adam Wharton, Anan Khalaili, Yeremy Pino, Jean-Philippe Mateta, Darío Osorio'],
  eve: ['Tarkowski, Pickford', 'Barry, Garner', 'Garner', 'Dewsbury-Hall, Garner, Hackney', 'Jordan Pickford, Vitalii Mykolenko, Jarrad Branthwaite, James Tarkowski, Merlin Röhl, James Garner, Hayden Hackney, Jack Grealish, Kiernan Dewsbury-Hall, Tyler Dibling, Thierno Barry'],
  ful: ['Cairney, Bassey', 'Gonzalo, Robinson, Iwobi, Muniz', 'Berge, Iwobi', 'Bobb, Iwobi, Kevin', 'Bernd Leno, Antonee Robinson, Calvin Bassey, David Affengruber, Kenny Tete, Shea Charles, Sander Berge, Alex Iwobi, Josh King, Oscar Bobb, Rodrigo Muniz'],
  hul: ['Coyle, Slater', 'McBurnie', 'Giles, Belloumi', 'Belloumi, Thomas, Slater, Giles', 'Konstantinos Tzolakis, Ryan Giles, Nobel Mendy, John Egan, Semi Ajayi, Brooke Norton-Cuffy, Sorba Thomas, Regan Slater, Matt Crooks, Mohamed Belloumi, Oli McBurnie'],
  ips: ['O\'Shea', 'Clarke, Emersonn, Philogene, Flemming', 'Davis, Núñez', 'Lukić, Fatawu, Philogene, Davis', 'Christian Walton, Leif Davis, Dara O\'Shea, Issa Diop, Abdoul Ouattara, Exequiel Palacios, Saša Lukić, Daizen Maeda, Julio Enciso, Abdul Fatawu, Emersonn'],
  lee: ['Ampadu', 'Calvert-Lewin, Nmecha', 'Stach, Wilson, Longstaff', 'Stach, Longstaff, Wilson', 'James Trafford, Tarik Muharemović, Nico Elvedi, James Justin, Gabriel Gudmundsson, Ao Tanaka, Ethan Ampadu, Jayden Bogle, Noah Okafor, Dominic Calvert-Lewin, Sean Longstaff'],
  mci: ['Dias, Haaland', 'Haaland, Fernández', 'Fernández', 'Cherki, Fernández, Anderson, Foden', 'Gianluigi Donnarumma, Joško Gvardiol, Marc Guéhi, Rúben Dias, Abdukodir Khusanov, Elliot Anderson, Ayyoub Bouaddi, Jérémy Doku, Enzo Fernández, Iliman Ndiaye, Erling Haaland'],
  mun: ['Fernandes, Maguire', 'Fernandes, Mbeumo', 'Rashford, Fernandes', 'Fernandes, Mbeumo', 'Senne Lammens, Luke Shaw, Lisandro Martínez, Harry Maguire, Diogo Dalot, Kobbie Mainoo, Youri Tielemans, Marcus Rashford, Bruno Fernandes, Bryan Mbeumo, Matheus Cunha'],
  new: ['Burn, Thiaw', 'Wissa, Osula, Barnes', 'Dedić, Hall, Barnes', 'Hall, Murphy, Barnes, Elanga', 'Lukáš Horníček, Lewis Hall, Dan Burn, Malick Thiaw, Lewis Miley, Nico González, Jacob Ramsey, Harvey Barnes, Joe Willock, Jacob Murphy, Matias Fernandez-Pardo'],
  nfo: ['Gibbs-White, Yates', 'Gibbs-White, Jesus, Wood', 'Gibbs-White, McAtee', 'McAtee, Williams, Gibbs-White, Schlager', 'Matz Sels, Murillo, Nikola Milenković, Jair Cunha, Neco Williams, Xaver Schlager, James McAtee, Daniel Muñoz, Morgan Gibbs-White, Liam Delap, Dan Ndoye'],
  sun: ['Xhaka, O\'Nien', 'Le Fée, Diarra, Hume', 'Xhaka, Isidor, Angulo', 'Xhaka, Le Fée, Hume, Rigg', 'Robin Roefs, Reinildo, Luke O\'Nien, Kevin Danso, Nordi Mukiele, Noah Sadiki, Granit Xhaka, Nilson Angulo, Enzo Le Fée, Trai Hume, Brian Brobbey'],
  tot: ['van de Ven', 'Solanke, Marmoush', 'Tel, Maddison, Marmoush', 'Sávio, Tel, Fernandes, Robertson, Maddison, Porro, Kudus', 'Antonín Kinský, Andy Robertson, Micky van de Ven, Jan Paul van Hecke, Pedro Porro, Mateus Fernandes, Sandro Tonali, Mathys Tel, James Maddison, Mohammed Kudus, Dominic Solanke'],
};
