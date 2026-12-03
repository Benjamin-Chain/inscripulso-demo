// Catálogo inicial de marcas y modelos comunes en Uruguay, para sugerir al completar
// el vehículo. No pretende ser exhaustivo: lo que no está se escribe a mano y se
// guarda igual (marca 'Otro' + aclaración, modelo como texto libre).
// Las marcas van ordenadas por frecuencia aproximada; se pueden ir ampliando.

export const CATALOGO_AUTOS = {
  'VOLKSWAGEN': ['GOL', 'GOL TREND', 'VOYAGE', 'FOX', 'POLO', 'VIRTUS', 'T-CROSS', 'NIVUS', 'TAOS', 'TIGUAN', 'AMAROK', 'SAVEIRO', 'UP', 'GOLF', 'JETTA', 'SURAN', 'BORA', 'PASSAT', 'CADDY', 'TRANSPORTER', 'SCIROCCO', 'SANTANA'],
  'CHEVROLET': ['ONIX', 'PRISMA', 'CORSA', 'CLASSIC', 'AGILE', 'CELTA', 'SPARK', 'CRUZE', 'TRACKER', 'S10', 'JOY', 'MONTANA', 'CAPTIVA', 'SONIC', 'AVEO', 'MERIVA', 'ASTRA', 'VECTRA', 'COBALT', 'SPIN', 'EQUINOX', 'N300', 'CHEVETTE', 'D-MAX'],
  'RENAULT': ['CLIO', 'SANDERO', 'LOGAN', 'DUSTER', 'KWID', 'CAPTUR', 'STEPWAY', 'SYMBOL', 'MEGANE', 'KANGOO', 'FLUENCE', 'OROCH', 'TWINGO', 'EXPRESS', 'KOLEOS', 'ARKANA', 'R4', 'R9', 'R12', 'R18', 'R19', 'LAGUNA', 'SCENIC'],
  'PEUGEOT': ['206', '207', '208', '307', '308', '301', '2008', '3008', '408', '405', '504', '106', '205', '306', 'PARTNER', 'EXPERT', 'BOXER', '1007'],
  'NISSAN': ['MARCH', 'VERSA', 'KICKS', 'SENTRA', 'TIIDA', 'FRONTIER', 'X-TRAIL', 'NOTE', 'LIVINA', 'QASHQAI', 'JUKE', 'MURANO', 'PATHFINDER', 'NAVARA', 'ALMERA', 'PRIMERA', 'MICRA'],
  'SUZUKI': ['SWIFT', 'CELERIO', 'ALTO', 'VITARA', 'GRAND VITARA', 'JIMNY', 'S-PRESSO', 'BALENO', 'FRONX', 'IGNIS', 'SX4', 'S-CROSS', 'ERTIGA', 'DZIRE', 'WAGON R', 'FUN', 'APV'],
  'FORD': ['FIESTA', 'KA', 'ECOSPORT', 'FOCUS', 'RANGER', 'ESCORT', 'MONDEO', 'FUSION', 'TRANSIT', 'KUGA', 'TERRITORY', 'F-100', 'F-150', 'ORION', 'COURIER', 'MAVERICK', 'BRONCO', 'EXPLORER', 'TAURUS', 'FALCON'],
  'FIAT': ['UNO', 'PALIO', 'SIENA', 'STRADA', 'ARGO', 'CRONOS', 'MOBI', 'PUNTO', '500', 'DUCATO', 'FIORINO', 'TORO', 'PULSE', 'FASTBACK', 'DOBLO', 'LINEA', 'BRAVO', 'IDEA', '147', 'TEMPRA', 'TIPO', 'PANDA'],
  'HYUNDAI': ['HB20', 'ACCENT', 'I10', 'GRAND I10', 'I20', 'I30', 'TUCSON', 'CRETA', 'SANTA FE', 'ELANTRA', 'H1', 'KONA', 'ATOS', 'GETZ', 'VELOSTER', 'EXCEL', 'IX35'],
  'TOYOTA': ['COROLLA', 'YARIS', 'ETIOS', 'HILUX', 'RAV4', 'CAMRY', 'PRIUS', 'LAND CRUISER', 'COROLLA CROSS', 'SW4', 'FORTUNER', 'HIACE', 'AURIS', 'AVENSIS', 'STARLET', 'TERCEL', 'CORONA', 'PASEO', 'C-HR', 'RUSH'],
  'CITROEN': ['C3', 'C4', 'C4 CACTUS', 'C4 LOUNGE', 'C5', 'C-ELYSEE', 'BERLINGO', 'XSARA', 'XSARA PICASSO', 'SAXO', 'C3 AIRCROSS', 'C5 AIRCROSS', 'JUMPY', 'JUMPER', 'AX', 'BX', 'C1'],
  'HONDA': ['CIVIC', 'FIT', 'CITY', 'HR-V', 'CR-V', 'ACCORD', 'WR-V', 'ODYSSEY', 'JAZZ'],
  'MERCEDES BENZ': ['CLASE A', 'CLASE B', 'CLASE C', 'CLASE E', 'CLA', 'GLA', 'GLC', 'GLE', 'SPRINTER', 'VITO', '180', '190', 'ML'],
  'BMW': ['SERIE 1', 'SERIE 3', 'SERIE 5', '118I', '320I', 'X1', 'X3', 'X5', 'X6', 'Z4'],
  'MITSUBISHI': ['L200', 'OUTLANDER', 'ASX', 'LANCER', 'MONTERO', 'PAJERO', 'ECLIPSE CROSS', 'COLT', 'SPACE STAR', 'GALANT'],
  'JAC': ['S2', 'S3', 'J2', 'J3', 'J4', 'J5', 'J6', 'T6', 'T8'],
  'CHERY': ['TIGGO', 'TIGGO 2', 'TIGGO 3', 'TIGGO 4', 'TIGGO 5', 'TIGGO 7', 'TIGGO 8', 'QQ', 'FACE', 'ARRIZO 5', 'ARRIZO 6', 'CIELO', 'FULWIN'],
  'KIA': ['PICANTO', 'RIO', 'CERATO', 'SPORTAGE', 'SORENTO', 'SOUL', 'SELTOS', 'SONET', 'CARNIVAL', 'STONIC', 'K2700', 'MORNING', 'OPTIMA', 'NIRO'],
  'GREAT WALL': ['HAVAL H6', 'HAVAL H2', 'HAVAL H1', 'WINGLE 5', 'WINGLE 6', 'HOVER', 'SAFE', 'POER'],
  'JEEP': ['RENEGADE', 'COMPASS', 'WRANGLER', 'GRAND CHEROKEE', 'CHEROKEE', 'COMMANDER', 'GLADIATOR', 'PATRIOT'],
  'LIFAN': ['X60', 'X50', '320', '520', '620', '720'],
  'GEELY': ['EMGRAND', 'EMGRAND X7', 'CK', 'MK', 'LC', 'COOLRAY', 'AZKARRA'],
  'BYD': ['F0', 'F3', 'S1', 'S2', 'S6', 'T3', 'E5', 'E6', 'QIN', 'TANG', 'HAN', 'DOLPHIN', 'DOLPHIN MINI', 'YUAN PLUS', 'SEAL', 'SONG PLUS', 'SHARK'],
  'AUDI': ['A1', 'A3', 'A4', 'A5', 'A6', 'A7', 'Q2', 'Q3', 'Q5', 'Q7', 'Q8', 'TT'],
  'FAW': ['V2', 'V5', 'N5', 'X40', 'T80', 'OLEY'],
  'DODGE': ['JOURNEY', 'CALIBER', 'RAM', 'DURANGO', 'CHARGER', 'NITRO'],
  'SUBARU': ['IMPREZA', 'XV', 'FORESTER', 'OUTBACK', 'LEGACY', 'WRX', 'LEVORG'],
  'MAZDA': ['MAZDA 2', 'MAZDA 3', 'MAZDA 6', 'CX-3', 'CX-5', 'CX-30', 'CX-9', '323', '626', 'DEMIO', 'BT-50'],
  'DAIHATSU': ['TERIOS', 'CHARADE', 'CUORE', 'APPLAUSE', 'SIRION', 'MOVE', 'FEROZA', 'HIJET', 'MATERIA', 'ROCKY'],
  'VOLVO': ['S40', 'S60', 'S80', 'V40', 'V50', 'V60', 'XC40', 'XC60', 'XC90', 'C30', '850', '240'],
  'OPEL': ['CORSA', 'ASTRA', 'VECTRA', 'KADETT', 'ZAFIRA', 'MERIVA', 'TIGRA', 'OMEGA', 'COMBO', 'AGILA'],
  'LAND ROVER': ['DEFENDER', 'DISCOVERY', 'DISCOVERY SPORT', 'FREELANDER', 'RANGE ROVER', 'RANGE ROVER EVOQUE', 'RANGE ROVER SPORT', 'RANGE ROVER VELAR'],
  'DAEWOO': ['MATIZ', 'LANOS', 'NUBIRA', 'TICO', 'CIELO', 'LEGANZA', 'RACER', 'ESPERO', 'DAMAS', 'TACUMA'],
  'ALFA ROMEO': ['145', '147', '156', '159', '166', 'GIULIETTA', 'MITO', 'GIULIA', 'STELVIO'],
  'LADA': ['NIVA', 'SAMARA', 'KALINA', 'GRANTA', 'VESTA', '2104', '2105', '2107', '2110', '21213'],
};

export const CATALOGO_MOTOS = {
  'HONDA': ['BIZ 125', 'CG 125', 'CG 150', 'TITAN 150', 'CB 125F', 'CB 190R', 'CB 300F', 'XR 150L', 'XRE 190', 'XRE 300', 'NXR 160 BROS', 'WAVE 110', 'CRF 230', 'TORNADO 250', 'CBR 250R', 'PCX 150', 'ELITE 125'],
  'YAMAHA': ['YBR 125', 'FZ 16', 'FZ 25', 'FZ-S', 'XTZ 125', 'XTZ 150', 'XTZ 250', 'CRYPTON', 'NMAX', 'FAZER 250', 'MT-03', 'MT-07', 'R3', 'YZF-R15', 'TENERE 250', 'XT 660'],
  'SUZUKI': ['GN 125', 'EN 125', 'AX 100', 'GIXXER 150', 'GIXXER 250', 'V-STROM 250', 'V-STROM 650', 'DR 650', 'BURGMAN 125', 'INTRUDER', 'KATANA'],
  'YUMBO': ['GS 125', 'GS 150', 'GTS 125', 'CITY 125', 'C 110', 'MAX 125'],
  'WINNER': ['ATOM', 'DIXIE 125', 'SPORT 150'],
  'ZANELLA': ['ZB 110', 'RX 150', 'RX 200', 'ZR 150', 'STX 200', 'SAPUCAI 150', 'PATAGONIA EAGLE 150', 'STYLER 150'],
  'MOTOMEL': ['BLITZ 110', 'CG 150', 'SKUA 150', 'SKUA 250', 'S2 150', 'STRATO 150', 'X3M 190', 'MAX 110'],
  'KENTON': ['GL 150', 'MASTER 125'],
  'VINCE': ['GRAND 150'],
  'CORVEN': ['ENERGY 110', 'HUNTER 150', 'EXPERT 150', 'TRIAX 250', 'TXR 250'],
  'BAJAJ': ['PULSAR 150', 'PULSAR NS 200', 'PULSAR 220', 'DOMINAR 400', 'BOXER', 'DISCOVER 125'],
  'KYMCO': ['AGILITY', 'LIKE', 'PEOPLE', 'DOWNTOWN 300', 'XCITING'],
  'ROYAL ENFIELD': ['CLASSIC 350', 'BULLET 350', 'METEOR 350', 'HIMALAYAN', 'INTERCEPTOR 650', 'CONTINENTAL GT 650'],
  'KTM': ['DUKE 200', 'DUKE 250', 'DUKE 390', 'RC 200', 'RC 390', 'ADVENTURE 390', 'EXC 300'],
  'KAWASAKI': ['NINJA 300', 'NINJA 400', 'Z400', 'Z650', 'Z900', 'KLR 650', 'VERSYS 650'],
  'HERO': ['HUNK 150', 'IGNITOR 125', 'HF DELUXE', 'XTREME 200S', 'SPLENDOR'],
  'TVS': ['APACHE 160', 'APACHE 200', 'STAR CITY', 'NTORQ'],
  'VESPA': ['PRIMAVERA', 'SPRINT', 'GTS 300', 'LX 125'],
  'PIAGGIO': ['LIBERTY', 'FLY', 'ZIP', 'MP3', 'TYPHOON'],
  'BENELLI': ['TNT 15', 'TNT 300', 'TNT 600', '502C', 'LEONCINO 250', 'IMPERIALE 400', 'TRK 502', '180S'],
  'SYM': ['SYMPHONY', 'ORBIT', 'JET 14', 'CRUISYM 300'],
  'KEEWAY': ['K-LIGHT 250', 'RKV 200', 'TX 200', 'SUPERLIGHT 200'],
  'MONDIAL': ['HD 254', 'LD 150', 'RD 150'],
  'GILERA': ['SMASH', 'VC 200'],
  'SHINERAY': ['XY 150', 'XY 200'],
  'BETA': [],
  'BMW': ['G 310 R', 'G 310 GS', 'F 750 GS', 'F 850 GS', 'R 1250 GS', 'S 1000 RR'],
  'HARLEY DAVIDSON': ['SPORTSTER', 'IRON 883', 'FAT BOY', 'STREET 750', 'ROAD KING'],
  'TRIUMPH': ['TIGER 800', 'STREET TRIPLE', 'BONNEVILLE', 'SPEED TWIN'],
  'DUCATI': ['MONSTER', 'SCRAMBLER', 'MULTISTRADA', 'PANIGALE'],
  'APRILIA': ['RS 125', 'RS 660', 'TUONO', 'DORSODURO'],
};

export const marcasDe = (catalogo) => Object.keys(catalogo);

export const modelosDe = (catalogo, marca) => catalogo[marca] || [];

// "GOL (VOLKSWAGEN)": el modelo va primero para que al escribir el modelo
// (lo que la gente suele saber) la sugerencia coincida desde el comienzo.
export const formatoMarcaModelo = (marca, modelo) => `${modelo} (${marca})`;

/** Todas las combinaciones modelo + marca del catálogo, para buscar por modelo sin elegir la marca antes. */
export const opcionesMarcaModelo = (catalogo) =>
  Object.entries(catalogo).flatMap(([marca, modelos]) => [...new Set(modelos)].map((modelo) => formatoMarcaModelo(marca, modelo)));

/** Si el texto es una combinación del catálogo ("GOL (VOLKSWAGEN)") devuelve { marca, modelo }; si no, null. */
export const parseMarcaModelo = (catalogo, texto) => {
  const buscado = (texto || '').trim().toLowerCase();
  if (!buscado) return null;
  for (const [marca, modelos] of Object.entries(catalogo)) {
    const modelo = modelos.find((m) => formatoMarcaModelo(marca, m).toLowerCase() === buscado);
    if (modelo) return { marca, modelo };
  }
  return null;
};
