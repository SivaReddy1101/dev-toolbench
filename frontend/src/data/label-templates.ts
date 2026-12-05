import type { LabelLanguage } from '../utils/label-convert';

export interface LabelTemplate {
  id: string;
  lang: LabelLanguage;
  label: string;
  widthIn: number;
  heightIn: number;
  code: string;
  defaults: Record<string, string>;
}

const SHIP = {
  recipient: 'Jane Developer',
  address: '742 Evergreen Terrace',
  city_state_zip: 'Springfield, OR 97477',
  order_id: 'ORD-2026-9482',
  tracking: '1Z999AA10123456784',
  weight: '2.4 LB',
};
const PRODUCT = { product_name: 'USB-C Dock Pro', price: '$49.99', sku: 'SKU-884210' };
const ADDRESS = { name: 'Alex Rivera', company: 'Acme Engineering Ltd.', street: '420 Market Street, Fl 4', city_zip: 'San Francisco, CA 94105' };
const ASSET = { asset_id: 'IT-004211', company: 'ACME LTD', phone: '555-0100' };

export const LABEL_TEMPLATES: LabelTemplate[] = [
  // ── ZPL ──
  {
    id: 'zpl-shipping-4x6',
    lang: 'zpl',
    label: 'Shipping 4×6"',
    widthIn: 4,
    heightIn: 6,
    code: `^XA
^CI28
^FO24,24^GB764,1170,4^FS
^FO24,24^GB764,110,110^FS
^FO44,52^FR^A0N,56,56^FDPRIORITY SHIPPING^FS
^FO44,160^A0N,26,26^FDFROM: DEV TOOLBENCH LOGISTICS^FS
^FO44,195^A0N,24,24^FD100 LOCALHOST AVE, SUITE 8001^FS
^FO24,245^GB764,3,3^FS
^FO44,270^A0N,28,28^FDSHIP TO:^FS
^FO44,310^A0N,44,44^FD{recipient}^FS
^FO44,365^A0N,32,32^FB480,3,6,L,0^FD{address}\\&{city_state_zip}^FS
^FO24,520^GB764,3,3^FS
^FO44,548^A0N,28,28^FDORDER: {order_id}^FS
^FO44,590^A0N,24,24^FDSERVICE: GROUND · 2 DAY^FS
^FO560,530^BQN,2,6^FDQA,https://track.local/{tracking}^FS
^FO24,790^GB764,3,3^FS
^FO80,830^BY3,2,200^BCN,200,Y,N,N^FD{tracking}^FS
^FO24,1100^GB764,3,3^FS
^FO44,1130^A0N,28,28^FDWEIGHT: {weight}^FS
^FO560,1130^A0N,28,28^FDBOX 1 OF 1^FS
^XZ`,
    defaults: SHIP,
  },
  {
    id: 'zpl-product-2x1',
    lang: 'zpl',
    label: 'Product 2×1"',
    widthIn: 2,
    heightIn: 1,
    code: `^XA
^FO12,10^GB382,183,2^FS
^FO24,22^A0N,26,26^FB240,1,0,L,0^FD{product_name}^FS
^FO262,22^A0N,30,30^FB120,1,0,R,0^FD{price}^FS
^FO40,62^BY2,2,80^BCN,80,Y,N,N^FD{sku}^FS
^XZ`,
    defaults: PRODUCT,
  },
  {
    id: 'zpl-retail-ean',
    lang: 'zpl',
    label: 'Retail EAN-13 2×1.25"',
    widthIn: 2,
    heightIn: 1.25,
    code: `^XA
^FO20,16^A0N,28,28^FD{product_name}^FS
^FO20,50^A0N,22,22^FD{variant}^FS
^FO270,16^A0N,34,34^FB110,1,0,R,0^FD{price}^FS
^FO50,90^BY2^BEN,120,Y,N^FD{ean}^FS
^XZ`,
    defaults: { product_name: 'Trail Socks', variant: 'Size M · Navy', price: '£9.50', ean: '590123412345' },
  },
  {
    id: 'zpl-asset-tag',
    lang: 'zpl',
    label: 'Asset tag 2×1" (Data Matrix)',
    widthIn: 2,
    heightIn: 1,
    code: `^XA
^FO8,8^GB390,187,3,B,2^FS
^FO20,20^BXN,6,200^FD{asset_id}^FS
^FO150,26^A0N,24,24^FDPROPERTY OF^FS
^FO150,54^A0N,30,30^FD{company}^FS
^FO150,100^A0N,40,40^FD{asset_id}^FS
^FO150,150^A0N,20,20^FDIf found call {phone}^FS
^XZ`,
    defaults: ASSET,
  },
  {
    id: 'zpl-address',
    lang: 'zpl',
    label: 'Address 3.5×1.1"',
    widthIn: 3.5,
    heightIn: 1.1,
    code: `^XA
^FO24,24^A0N,34,34^FD{name}^FS
^FO24,68^A0N,28,28^FD{company}^FS
^FO24,106^A0N,26,26^FD{street}^FS
^FO24,142^A0N,26,26^FD{city_zip}^FS
^XZ`,
    defaults: ADDRESS,
  },
  {
    id: 'zpl-two-labels',
    lang: 'zpl',
    label: 'Two labels (multi-label demo)',
    widthIn: 3,
    heightIn: 2,
    code: `^XA
^CF0,40
^FO30,30^FDBIN A-01^FS
^FO30,90^BY3^BCN,120,Y,N,N^FDA-01-001^FS
^XZ
^XA
^CF0,40
^FO30,30^FDBIN A-02^FS
^FO30,90^BY3^BCN,120,Y,N,N^FDA-02-001^FS
^XZ`,
    defaults: {},
  },

  // ── EPL2 ──
  {
    id: 'epl-shipping-4x6',
    lang: 'epl',
    label: 'Shipping 4×6"',
    widthIn: 4,
    heightIn: 6,
    code: `N
q812
Q1218,24
; frame and title bar
X20,20,4,792,1198
LO20,20,772,100
A44,46,0,4,2,2,R,"PRIORITY SHIPPING"
A44,150,0,3,1,1,N,"FROM: DEV TOOLBENCH LOGISTICS"
A44,180,0,3,1,1,N,"100 LOCALHOST AVE, SUITE 8001"
LO20,230,772,3
A44,256,0,3,1,1,N,"SHIP TO:"
A44,290,0,4,2,2,N,"{recipient}"
A44,350,0,4,1,1,N,"{address}"
A44,380,0,4,1,1,N,"{city_state_zip}"
LO20,520,772,3
A44,548,0,4,1,1,N,"ORDER: {order_id}"
b560,530,Q,m2,s6,eM,"https://track.local/{tracking}"
LO20,790,772,3
B80,830,0,1,3,6,200,B,"{tracking}"
LO20,1100,772,3
A44,1130,0,4,1,1,N,"WEIGHT: {weight}"
P1`,
    defaults: SHIP,
  },
  {
    id: 'epl-product-2x1',
    lang: 'epl',
    label: 'Product 2×1"',
    widthIn: 2,
    heightIn: 1,
    code: `N
q406
Q203,24
X10,10,2,396,193
A24,22,0,3,1,1,N,"{product_name}"
A290,22,0,4,1,1,N,"{price}"
B40,62,0,1,2,4,80,B,"{sku}"
P1`,
    defaults: PRODUCT,
  },
  {
    id: 'epl-address',
    lang: 'epl',
    label: 'Address 3.5×1.1"',
    widthIn: 3.5,
    heightIn: 1.1,
    code: `N
q711
Q224,24
A24,24,0,4,1,2,N,"{name}"
A24,80,0,3,1,1,N,"{company}"
A24,112,0,3,1,1,N,"{street}"
A24,144,0,3,1,1,N,"{city_zip}"
P1`,
    defaults: ADDRESS,
  },
  {
    id: 'epl-asset-qr',
    lang: 'epl',
    label: 'Asset tag 2×1" (QR)',
    widthIn: 2,
    heightIn: 1,
    code: `N
q406
Q203,24
X8,8,3,398,195
b20,24,Q,m2,s4,eM,"{asset_id}"
A150,26,0,2,1,1,N,"PROPERTY OF"
A150,54,0,3,1,1,N,"{company}"
A150,100,0,4,1,2,N,"{asset_id}"
A150,160,0,1,1,1,N,"If found call {phone}"
P1`,
    defaults: ASSET,
  },
  {
    id: 'epl-two-labels',
    lang: 'epl',
    label: 'Two labels (multi-label demo)',
    widthIn: 3,
    heightIn: 2,
    code: `N
q609
Q406,24
A30,30,0,4,2,2,N,"BIN A-01"
B30,100,0,1,3,6,120,B,"A-01-001"
P1
N
A30,30,0,4,2,2,N,"BIN A-02"
B30,100,0,1,3,6,120,B,"A-02-001"
P1`,
    defaults: {},
  },

  // ── TSPL ──
  {
    id: 'tspl-shipping-4x6',
    lang: 'tspl',
    label: 'Shipping 4×6"',
    widthIn: 4,
    heightIn: 6,
    code: `SIZE 4,6
GAP 0.12,0
DIRECTION 1
CLS
BOX 20,20,792,1198,4
TEXT 44,40,"0",0,20,20,"PRIORITY SHIPPING"
REVERSE 20,20,772,100
TEXT 44,150,"3",0,1,1,"FROM: DEV TOOLBENCH LOGISTICS"
TEXT 44,180,"3",0,1,1,"100 LOCALHOST AVE, SUITE 8001"
BAR 20,230,772,3
TEXT 44,256,"3",0,1,1,"SHIP TO:"
TEXT 44,290,"0",0,16,16,"{recipient}"
BLOCK 44,350,480,110,"0",0,11,11,0,1,"{address}\\[L]{city_state_zip}"
BAR 20,520,772,3
TEXT 44,548,"0",0,10,10,"ORDER: {order_id}"
QRCODE 560,530,M,6,A,0,"https://track.local/{tracking}"
BAR 20,790,772,3
BARCODE 80,830,"128",200,2,0,3,3,"{tracking}"
BAR 20,1100,772,3
TEXT 44,1130,"0",0,10,10,"WEIGHT: {weight}"
PRINT 1`,
    defaults: SHIP,
  },
  {
    id: 'tspl-product-50x25',
    lang: 'tspl',
    label: 'Product 50×25 mm',
    widthIn: 50 / 25.4,
    heightIn: 25 / 25.4,
    code: `SIZE 50 mm,25 mm
GAP 2 mm,0 mm
DIRECTION 1
CLS
BOX 10,10,390,190,2
TEXT 24,22,"0",0,9,9,"{product_name}"
TEXT 380,22,"0",0,11,11,3,"{price}"
BARCODE 40,62,"128",80,2,0,2,2,"{sku}"
PRINT 1`,
    defaults: PRODUCT,
  },
  {
    id: 'tspl-asset-dm',
    lang: 'tspl',
    label: 'Asset tag 50×25 mm (Data Matrix)',
    widthIn: 50 / 25.4,
    heightIn: 25 / 25.4,
    code: `SIZE 50 mm,25 mm
GAP 2 mm,0 mm
DIRECTION 1
CLS
BOX 8,8,392,192,3,10
DMATRIX 20,20,120,120,"{asset_id}"
TEXT 150,26,"0",0,8,8,"PROPERTY OF"
TEXT 150,54,"0",0,10,10,"{company}"
TEXT 150,100,"0",0,14,14,"{asset_id}"
TEXT 150,150,"0",0,7,7,"If found call {phone}"
PRINT 1`,
    defaults: ASSET,
  },
  {
    id: 'tspl-address',
    lang: 'tspl',
    label: 'Address 90×30 mm',
    widthIn: 90 / 25.4,
    heightIn: 30 / 25.4,
    code: `SIZE 90 mm,30 mm
GAP 3 mm,0 mm
DIRECTION 1
CLS
TEXT 24,24,"0",0,12,12,"{name}"
TEXT 24,72,"0",0,10,10,"{company}"
TEXT 24,110,"0",0,9,9,"{street}"
TEXT 24,146,"0",0,9,9,"{city_zip}"
PRINT 1`,
    defaults: ADDRESS,
  },
  {
    id: 'tspl-two-labels',
    lang: 'tspl',
    label: 'Two labels (multi-label demo)',
    widthIn: 3,
    heightIn: 2,
    code: `SIZE 3,2
GAP 0.12,0
CLS
TEXT 30,30,"0",0,14,14,"BIN A-01"
BARCODE 30,100,"128",120,2,0,3,3,"A-01-001"
PRINT 1
CLS
TEXT 30,30,"0",0,14,14,"BIN A-02"
BARCODE 30,100,"128",120,2,0,3,3,"A-02-001"
PRINT 1`,
    defaults: {},
  },
];

export const templatesFor = (lang: LabelLanguage) => LABEL_TEMPLATES.filter((t) => t.lang === lang);
