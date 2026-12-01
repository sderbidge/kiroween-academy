import Phaser from 'phaser';
import { Title } from './scenes/Title';
import { Create } from './scenes/Create';
import { Hub } from './scenes/Hub';
import { Race } from './scenes/Race';
import { Shop } from './scenes/Shop';
import { Mirror } from './scenes/Mirror';
import { Boutique } from './scenes/Boutique';
import { Modes } from './scenes/Modes';

new Phaser.Game({
  type: Phaser.AUTO, width: 800, height: 480, backgroundColor: '#1b1030',
  pixelArt: true,
  physics: { default: 'arcade' },
  scene: [Title, Create, Hub, Modes, Race, Shop, Mirror, Boutique],
});
