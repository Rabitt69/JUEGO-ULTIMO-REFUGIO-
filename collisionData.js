// ===== CONFIGURACIÓN · COLISIÓN DE LOS MAPAS GLB (GENERADO por tools/generar_colision.py) =====
// Cuadrícula de bloqueo de 0,2 m por mapa, calculada a partir de la geometría real de cada GLB
// (paredes, maquinaria, columnas, el tren y los fosos de las vías), ya con la escala, rotación y posición del mapa.
// Un 1 = celda ocupada por algo sólido entre 0,45 m y 1,70 m sobre el suelo local. Los bits van empaquetados
// por filas (z creciente) y de izquierda a derecha (x creciente); `data` está en base64.
export const COLLISION_DATA = {
  1: { // factory
    x0: -7.25, z0: -32.6, cell: 0.2, cols: 73, rows: 223,
    bounds: { minX: -5.75, maxX: 5.75, minZ: -31.1, maxZ: 10.4 },
    data:
      '//////////////////////////////////////////////////////////////////////////////////////////////////6A' +
      'AAAAAAAA//9AAAAAAAAAf/+gAAAAA+AAP//QAAAAAzAAH//oAAAAAYgAD//0AAAAAMwAB//6AAAAAD4AA//9AAAAAB4AAf/+gAAA' +
      'AAAAAP//QAAAAAAAAH//pgAAQAAMAD//0wAAP//+AB//6AAAH///AA//9AAAAAAAAAf/+gAAA////8P//QAAAf///+H//oAAAP//' +
      '//D//0AAAH////h///gAAD////z//8QAAB////5P/+IAAA////8n//EAAAf///+T//iAAAP////J///AAAH////n//6YAAEAADAA' +
      '//9EAAD////4f/+gAAA////8P//QAAAf///+H//oAAAP////D//0AAAH////h//6AAAD////w//9AAAB////4f/+gAAA////8P//' +
      'wAAAf///+H//oAAAP////D//0AAAP////h//6AAAEDAAAA//9EAAD///gAf/+mAABAwAwAP//QAAAgYAAAH//vgAAQMAAAD//3wA' +
      'AL2AAAB//74AAH+AAAA//98AAAAAAAAf/++AAAAAAAAP//fAAAAAAAAH//vgAAAAAAAD//3wAAAAAAAB//6AAAAAAAAA//9AAAAA' +
      'AAAAf/+gAAAAAAAAP//QAAAAAAAAH//oAAAAAAAAD///AAAAAAAAH//4/AAAAAAACf/8YuAAAAAABP/+MfAAAAAAAn//HcAAAAAA' +
      'AT///+AAAAAAAP//3/gAAAAAAB//6/gAAAAAAA//9HAAAAAAAAf/+gAAAAAAAAP//QAAAAAAAAH//oAAAAAAAAD//0AAAAAAAAB/' +
      '/64AAAAAAAA//90AAAAAAAAf//6AAAAAAAAP//XAAAAAAAAH//oAAAAAAAAD//0AAAAAAAAB//6YAAAAAAAA//98AAD///4Af/+/' +
      'AAB////gP//fAAAP///wH//rgAAH///4D//0AAAD///8B//6AAAB///+A//9AAAA////Af/+gAAAf///gP//QAAAP///wH//oAAA' +
      'H///4D//0AAAD///8B//6AAAB///+A//9AAAAfAAAAf/+gAAAP///gP//QAAAH///wH//+AAAH///4P//xAAAD///8E//4gAAA//' +
      '/+Cf/8QAAAf///BP//4AAAP///g///QAAAH///wH//oAAAAP//4D//0AAAAH//8B//6AAAAAAAAA//9AAAAAAAAAf/+gAAAAAAAA' +
      'P//QAAAAAAAAH//oAAAAAAAAD//0AAAAAAAAB//+AAABAEAQA//9AAAAgC/vAf/+gAAAAAfzwP//cAAAAAP54H//uAAAAAH8AD//' +
      '3AAAAAAAAB//7gAAAAAAAA//9wAAAAAAAAf/+4AAAAAAAAP//cAAAAAAAAH//uAAAAAAAAD//3AAAAAAAAB//7gAAAAAAAA//9wA' +
      'AAAAAAAf/+4AAAAAAAAP//cAAAAAAAAH//uAAAAAAAAD//34AAAAAAAB//78AAAAAAAA//9+AAAAAAAAf/+/AAAAAAAAP//8AAAA' +
      'AAAAf//mAAAAAAAAJ//zAAAAAAAAE//5gAAAAAAB+f//wAAAAAAA///+4AAAAAAAf///cAAAAAAAPz//uAAAAAAABh//3AAAAAAA' +
      'AA//7gAAAAAAAAf/9+AAAAAAAAP/+/AAAAAAAAH//TwAAAAAAAD//vtwAAAAAAB///i4AAAAAAA//7zgAAAAAAAf/9/wAAAAAAAP' +
      '/+/4AAAAAAAH//f+AAAAAAAP//v8AAAAAAAD//3AAAAAAAAB//7gAAAAAAAA//9wAAAAAAAAf/+4AAAAAAAAP//cAAAAAAAAH//u' +
      'AAAAAAAAD//3AAAAAAAAB//7gAAAAAAAA//9AAAAAAAAAf/+gAAAAAAAAP//QAAAAAAAAH//oAAAAAAAAD//0AAAAAAAAB//6AAA' +
      'AAAAAA///wAAAAAAAB//+IAAAAAAAAn//EAAAAAAAAT//iAAAAAAAAJ//xAAAAAAAAE///gAAAAAAAD//9OAAAAAAAAf/+nAAAAA' +
      'AAAP//TgAAAAAAAH//4AAAAAAAAD//8AAAAAAAAB//+AAAAAAAAA///AAAAAAAAAf//gAAAAAAAAP//wAAAAAAAAH//4AAAAAAAA' +
      'D//0AAAAAAAAB//6AAAAAAAAA//9AAAAAAAAAf/+gAAAAAAAAP//QAAAAAAAAH//oAAAAAAAAD//0AAAAAAAAB//6AAAAAAAAA//' +
      '9AAAAAAAAAf/+gAAAAAAAAP//QAAAAAAAAH//oAAAAAAAAD//0AAAAAAAAB//6gAAAAAAAA//98AAAAAAAAf/++AAAAAAAAP//fA' +
      'AAAAAAAH//vgAAAAAAAD//3wAAAAAAAB///4AAAAAAAD//84AAAAAAABP/+IAAAAAAAAn//EAAAAAAAAT//iAAAAAAAAJ///AAAA' +
      'AAAAH//6AAAAAAAAA//9AAAAAAAAAf/+gAAAAAAAAP//QAAAAAAAAH//oAAAAAAAAD//0AAAAAAAAB//6AAAAAAAAA//9AAAAAAA' +
      'AAf/+gAAAAAAAAP/////////////////////////////////////////////////////////////////////////////////////' +
      '/////////////g==',
  },
  2: { // metro
    x0: -7.6, z0: -110.5, cell: 0.2, cols: 76, rows: 610,
    bounds: { minX: -6.1, maxX: 6.1, minZ: -109, maxZ: 10 },
    data:
      '////8AAAAAAH/////wAAAAAAf/////AAAAAAB/////84AAAAHn/////ygAAAASf/////KAAAABJ/////84AAAAHn/////wAAAAAA' +
      'f/////AAAAAAB/////8AAAAAAH/////wAAAAAAf/////AAAAAAB/////8AAAAAAH/////wAAAAAAf/////AAAAAAB/////8AAAAA' +
      'AH/////wAAAAAAf/////AAAAAAB/////8AAAAAAH/////wAAAAAAf/////AAAAAAB/////8AAAAAAH/////wB//+AAf/////AH//' +
      '4AB/////8Af//gAH/////wB//+AAf/////AH//4AB/////8Af//gAH/////zh//+Aef/////KH//4BJ/////8o///wEn/////zj/' +
      '//Aef/////AP//8AB/////8A///wAH/////wD///AAf/////AP//8AB/////8A///wAH/////wD///AAf/////AP//8AB/////8A' +
      '///wAH/////wD///AAf/////AP//8AB/////8A///wAH/////wD///AAf/////AP//8AB/////8A///wAH/////wD///AAf/////' +
      'AP//8AB/////8A///wAH/////wD///AAf/////AP//8AB/////8A///wAH/////wD///AAf/////OP//8B5/////8owAAwEn////' +
      '/yjAADASf/////OMAAMB5/////8AwAAwAH/////wDAADAAf/////gMAAMAB/////+AwAAwAH/////wDAADAAf/////AMAAMAB///' +
      '//8AwAAwAH/////wDAADAAf/////AMAAMAB/////8AwAAwAH/////wDAADAAf/////AMAAMAB/////8AwAAwAH/////wDAADAAf/' +
      '////AMAAMAB/////8AwAAwAH/////wDAADAAf/////AMAAMAB/////8AwAAwAH/////wDAADAAf/////AMAAMAB/////84wAAwHn' +
      '/////yjAADASf/////KAAAABJ/////84AAAAHn/////wAAAAAAf/////AAAAAAB/////8AAAAAAH/////wAAAAAAf/////AAAAAA' +
      'B/////8AAAAAAH/////wAAAAAAf/////AAAAAAB/////8AAAAAAH/////wAAAAAAf/////AAAAAAB/////8AAAAAAH/////wAAAA' +
      'AAf/////AAAAAAB/////8AAAAAAH/////wAAAAAAf/////AAAAAAB/////8AAAAAAH/////wAAAAAAf/////AAAAAAB/////8AAA' +
      'AAAH/////zgAAAAef/////KAAAABJ/////8oAAAAEn/////zgAAAAef/////AAAAAAB/////8AAAAAAH/////wAAAAAAf/////AA' +
      'AAAAB/////8AAAAAAH/////wAAAAAAf/////AAAAGAB/////8AAAAf///////wAAAB////////AAAAP///////8AAAA////////w' +
      'AAAD////////AAAAP///////8AAAA////////wAAAD////////AAAAH///////8AAAAf///////wAAAA////////AAAAH///////' +
      '8AAAGf///////wAAAZ////////gAABn///////8AAAAf///////wAAAA////////AAAAH///////8AAAAf///////wAAHh//////' +
      '//AAAeH///////8AAB4f///////4AAHg////////AAAeH///////8AAB4f///////wAAHh////////AAAeH///////8AAB4/////' +
      '///wAAAD////////AAAAP///////8AAAA////////wAAAD////////AAAAP///////8AAAAf///////wAAAA////////AAAAH///' +
      '////+AAAAf///////4AAAZ////////AAABn///////8AAAGf///////wAAAA////////AAAAH///////8AAAAf///////wAAAB//' +
      '//////AAAAH///////+AAAAf///////wAAAA////////AAAAH///////8AAAAf///////wAAAB////////AAAAH///////8AAAAf' +
      '///////wAAAD////////AAAAP///////8AAAA////////wAAAD////////AAAAP///////8AAAA////////wAAAA////////gAAA' +
      'H///////8AAAAf///////wAAHh////////AAAfn///////8AAB+f///////wAAH4////////AAAeH///////8AAB4f///////4AA' +
      'Hh////////gAAeH///////8AAB4f///////wAAHg////////AAAAH///////8AAAAf///////wAAAB////////AAAAH///////8A' +
      'AAAf///////wAAAA////////AAAAP///////8AAAA////////wAAAD////////AAAAP///////8AAAA////////4AAAD////////' +
      'AAAAH///////8AAAAf///////wAAAB////////AAAAH///////8AAAGf///////wAAAY////////AAABn///////+AAAAf//////' +
      '/wAAAB////////AAAAH///////8AAAAf///////wAAAA////////AAAAH///////8AAAAf///////wAAAB////////AAAAH/////' +
      '//8AAAAf///////wAAAA////////AAAAH///////8AAAA////////wAAAD////////AAAeP///////+AAB4////////wAAHj////' +
      '////AAAeP///////8AAB4f///////wAAHh////////AAAeH///////8AAB4f///////wAAH4////////gAABn///////8AAAGf//' +
      '/////wAAAB////////AAAAH///////8AAAAf///////wAAAA////////AAAAH///////8AAAAf///////wAAAB////////AAAAH/' +
      '//////8AAAAf///////wAAAA////////AAAAH///////8AAAAf///////4AAAD////////gAAAP///////8AAAA////////wAAAD' +
      '////////AAAAP///////8AAAA////////wAAAB////////AAAAH///////8AAAAf///////4AAAB////////AAABj///////8AAA' +
      'Gf///////wAAAZ////////AAAAH///////8AAAAf///////wAAAB////////AAAAD///////8AAAAf///////wAAAB////////AA' +
      'AeH///////8AAB4f///////wAAHh////////AAAeD///////+AAB4f///////wAAHh////////AAAeP///////8AAB4////////w' +
      'AAHj////////AAAeP///////8AAAA////////wAAAD////////gAAAH///////+AAAAf///////wAAAB////////AAAAD///////' +
      '8AAAGf///////wAAAZ////////AAABn///////8AAAAf///////wAAAB////////AAAAD///////8AAAAf///////wAAAB//////' +
      '//AAAAH///////8AAAAf///////wAAAB////////gAAAD///////8AAAAf///////wAAAB////////AAAAH///////8AAAA/////' +
      '///wAAAD////////AAAAP///////8AAAA////////4AAAD////////AAAAP///////8AAAAf///////wAAAB////////AAAAD///' +
      '////8AAAAf///////wAAAZ////////AAABn///////8AAB+f///////wAAHh////////AAAeD///////8AAB4f///////wAAHh//' +
      '//////AAAeH///////8AAB4f///////4AAHh////////AAAeD///////8AAAAf///////wAAAB////////AAAAH///////8AAAAf' +
      '///////wAAAD////////AAAAP///////+AAAA////////wAAAD////////AAAAP///////8AAAA////////wAAAB////////AAAA' +
      'D///////8AAAAf///////wAAAB////////AAABn///////8AAAGf///////wAAAZ////////AAAAD///////8AAAAf///////wAA' +
      'AB////////gAAAH///////+AAAAf///////wAAAB////////AAAAD///////8AAAAf///////wAAAB////////AAAAH///////8A' +
      'AAAf///////wAAAB////////gAAAP///////8AAAA////////wAAHj////////AAAeP///////8AAB4////////wAAHj////////' +
      'AAAeD///////8AAB4f///////wAAHh////////AAAeH///////8AAB+f///////wAAAZ////////AAABj///////8AAAAf//////' +
      '/4AAAB////////AAAAH///////8AAAAf///////wAAAB////////AAAAD///////8AAAAf///////wAAAB////////AAAAH/////' +
      '//+AAAAf///////4AAAB////////AAAAD///////8AAAA////////wAAAD////////AAAAP///////8AAAA////////wAAAD////' +
      '////AAAAP///////8AAAAf///////wAAAB////////AAAAH///////8AAAAf///////wAAAZ////////AAABj///////+AAAGf//' +
      '/////wAAAB////////AAAAH///////8AAAAf///////wAAAB////////AAAAD///////8AAAAf///////wAAAB////////gAAeH/' +
      '//////8AAB4f///////wAAHh////////AAAeH///////8AAB4P///////wAAHj////////AAAeP///////8AAB4////////wAAHj' +
      '////////AAAeP///////8AAAA////////wAAAB////////AAAAH///////8AAAAf///////wAAAB////////gAABn///////8AAA' +
      'GP///////wAAAZ////////AAAAH///////8AAAAf///////wAAAB////////AAAAH///////8AAAAP///////4AAAB////////AA' +
      'AAH///////8AAAAf///////wAAAB////////AAAAH///////8AAAAP///////wAAAB////////AAAAP///////8AAAA////////w' +
      'AAAD////////AAAAP///////8AAAA////////wAAAD////////AAAAH///////+AAAAf///////4AAAB////////AAAAH///////' +
      '8AAAGP///////wAAAZ////////AAABn///////8AAAAf///////wAAAB////////AAAAH///////+AAAAP///////wAAAB//////' +
      '//AAAAH///////8AAAAf///////wAAHh////////AAAeH///////8AAB4P///////wAAHh////////AAAeH///////8AAB4/////' +
      '///wAAHj////////AAAeP///////8AAB4////////wAAHj////////gAAAP///////8AAAAf///////wAAAB////////AAAAH///' +
      '////8AAAAP///////wAAAZ////////AAABn///////8AAAGf///////4AAAB////////gAAAH///////8AAAAP///////wAAAB//' +
      '//////AAAAH///////8AAAAf///////wAAAB////////AAAAH///////8AAAAP///////wAAAB////////AAAAH///////8AAAAf' +
      '///////wAAAD////////AAAAP///////8AAAA////////4AAAD////////AAAAP///////8AAAA////////wAAAB////////AAAA' +
      'H///////8AAAAP///////wAAAB////////AAABn///////+AAAGf///////wAAAZ////////AAAAH///////8AAAAP///////wAA' +
      'AB////////AAAAH///////8AAAAf///////wAAAB////////AAAAH///////8AAB4P///////wAAHh////////AAAeH///////8A' +
      'AB4f///////wAAHh////////AAAeP///////+AAB4////////wAAHj////////AAAeP///////8AAB4////////wAAAD////////' +
      'AAAAH///////8AAAAP///////wAAAB////////gAAAH///////8AAAGf///////wAAAZ////////AAABn///////8AAAAP//////' +
      '/wAAAB////////AAAAH///////8AAAAf///////wAAAB////////AAAAH///////8AAAAP///////wAAAB////////AAAAH/////' +
      '//8AAAAf///////4AAAB////////gAAAH///////8AAAA////////wAAAD////////AAAAP///////8AAAA////////wAAAD////' +
      '////AAAAP///////8AAAAP///////4AAAB////////AAAAH///////8AAAAf///////wAAAZ////////AAABn///////8AAAGf//' +
      '/////wAAAA////////AAAAH///////8AAAAf///////wAAAB////////AAAAH///////8AAAAf///////wAAAA////////AAAeH/' +
      '//////+AAB4f///////wAAHh////////AAAeH///////8AAB4f///////wAAHj////////AAAeP///////8AAB4////////wAAHj' +
      '////////gAAeP///////+AAAA////////wAAAA////////AAAAH///////8AAAAf///////wAAAB////////AAABn///////8AAA' +
      'Gf///////wAAAY////////AAAAH///////8AAAAf///////wAAAB////////AAAAH///////8AAAAf///////wAAAA////////gA' +
      'AAH///////8AAAAf///////wAAAB////////AAAAH///////8AAAAf///////wAAAA////////AAAAP///////8AAAA////////4' +
      'AAAD////////AAAAP///////8AAAA////////wAAAD////////AAAAH///////8AAAAf///////wAAAB////////AAAAH///////' +
      '8AAAGf///////wAAAY////////AAABn///////8AAAAf///////wAAAB////////AAAAH///////8AAAAf///////wAAAA//////' +
      '//AAAAH///////8AAAAf///////wAAAB////////AAAAH///////8AAAAf///////wAAAA////////AAAAH///////8AAAAf////' +
      '///wAAAB////////////////////////////////////////////////////////////////////////////////////////////' +
      '////////////////////////////////////////////////////////////////////////////////////////////////////' +
      '//////////////////////////8=',
  },
};
