/** What the shop sells: the generator draws its products from this, the page's filters name them. */

export interface CategorySpec {
  /** Nouns a product name is made from. */
  nouns: string[]
  /** The category's price range in RSD, from its cheapest to its dearest products. */
  price: [min: number, max: number]
}

export interface Seller {
  name: string
  city: string
}

export interface DepartmentSpec {
  categories: Record<string, CategorySpec>
  /** The department's sellers, named after common Serbian surnames, each in one Serbian city. */
  sellers: Seller[]
}

export const departments: Record<string, DepartmentSpec> = {
  Electronics: {
    categories: {
      Laptops: {
        nouns: ['laptop', 'ultrabook', 'gaming laptop', '2-in-1 laptop'],
        price: [45000, 320000],
      },
      Smartphones: { nouns: ['smartphone', 'phone'], price: [12000, 190000] },
      Headphones: {
        nouns: ['wireless headphones', 'earbuds', 'over-ear headphones', 'gaming headset'],
        price: [1500, 55000],
      },
      Televisions: {
        nouns: ['4K TV', 'OLED TV', 'smart TV', 'QLED TV'],
        price: [25000, 400000],
      },
      Cameras: {
        nouns: ['mirrorless camera', 'action camera', 'compact camera'],
        price: [15000, 350000],
      },
      'Smart home': {
        nouns: ['smart plug', 'smart bulb', 'video doorbell', 'robot vacuum'],
        price: [1200, 90000],
      },
    },
    sellers: [
      { name: 'Ilić Tech', city: 'Beograd' },
      { name: 'Petrović Elektronika', city: 'Novi Sad' },
      { name: 'Jovanović Digital', city: 'Niš' },
      { name: 'Nikolić Gadgets', city: 'Kragujevac' },
    ],
  },
  'Home & kitchen': {
    categories: {
      Cookware: {
        nouns: ['frying pan', 'saucepan', 'wok', 'casserole dish', 'pressure cooker'],
        price: [1500, 25000],
      },
      'Small appliances': {
        nouns: ['coffee machine', 'blender', 'air fryer', 'toaster', 'electric kettle'],
        price: [2500, 80000],
      },
      Furniture: {
        nouns: ['sofa', 'armchair', 'dining table', 'bookshelf', 'desk', 'bed frame'],
        price: [8000, 250000],
      },
      Bedding: {
        nouns: ['duvet cover set', 'pillow', 'mattress topper', 'blanket'],
        price: [1500, 30000],
      },
      Lighting: {
        nouns: ['floor lamp', 'desk lamp', 'pendant light', 'LED strip'],
        price: [1200, 40000],
      },
    },
    sellers: [
      { name: 'Stanković Living', city: 'Beograd' },
      { name: 'Đorđević Home', city: 'Niš' },
      { name: 'Pavlović Interior', city: 'Subotica' },
      { name: 'Milošević Kitchen', city: 'Čačak' },
    ],
  },
  Fashion: {
    categories: {
      "Men's clothing": {
        nouns: ['shirt', 'jacket', 'jeans', 'hoodie', 'chinos', 'coat'],
        price: [1500, 35000],
      },
      "Women's clothing": {
        nouns: ['dress', 'blouse', 'skirt', 'cardigan', 'coat', 'jeans'],
        price: [1500, 40000],
      },
      Shoes: {
        nouns: ['sneakers', 'boots', 'loafers', 'sandals', 'running shoes'],
        price: [2500, 30000],
      },
      Bags: {
        nouns: ['backpack', 'tote bag', 'crossbody bag', 'wallet', 'suitcase'],
        price: [1500, 45000],
      },
      Watches: { nouns: ['watch', 'smartwatch', 'chronograph'], price: [3000, 120000] },
    },
    sellers: [
      { name: 'Kovačević Style', city: 'Novi Sad' },
      { name: 'Todorović Wear', city: 'Kraljevo' },
      { name: 'Lazić Boutique', city: 'Beograd' },
      { name: 'Pavlović Fashion', city: 'Zrenjanin' },
    ],
  },
  'Sports & outdoors': {
    categories: {
      Fitness: {
        nouns: ['yoga mat', 'dumbbell set', 'kettlebell', 'resistance bands', 'treadmill'],
        price: [800, 150000],
      },
      Cycling: {
        nouns: ['road bike', 'mountain bike', 'bike helmet', 'bike light', 'e-bike'],
        price: [1500, 350000],
      },
      Camping: {
        nouns: ['tent', 'sleeping bag', 'camping stove', 'hiking backpack', 'headlamp'],
        price: [1200, 60000],
      },
      'Team sports': {
        nouns: ['football', 'basketball', 'volleyball', 'goalkeeper gloves'],
        price: [900, 15000],
      },
    },
    sellers: [
      { name: 'Stojanović Sport', city: 'Beograd' },
      { name: 'Radovanović Outdoor', city: 'Čačak' },
      { name: 'Mitrović Fitness', city: 'Niš' },
      { name: 'Savić Cycling', city: 'Novi Sad' },
    ],
  },
  Beauty: {
    categories: {
      Skincare: {
        nouns: ['face cream', 'serum', 'cleanser', 'sunscreen', 'face mask'],
        price: [600, 12000],
      },
      Haircare: {
        nouns: ['shampoo', 'conditioner', 'hair dryer', 'straightener'],
        price: [500, 25000],
      },
      Fragrance: { nouns: ['eau de parfum', 'eau de toilette', 'body mist'], price: [2000, 25000] },
    },
    sellers: [
      { name: 'Vasić Beauty', city: 'Beograd' },
      { name: 'Ristić Care', city: 'Kragujevac' },
      { name: 'Popović Cosmetics', city: 'Subotica' },
      { name: 'Marinković Glow', city: 'Novi Sad' },
    ],
  },
  'Toys & games': {
    categories: {
      'Building sets': {
        nouns: ['building set', 'construction kit', 'marble run'],
        price: [1000, 30000],
      },
      'Board games': {
        nouns: ['board game', 'card game', 'puzzle', 'chess set'],
        price: [900, 8000],
      },
      'Outdoor toys': {
        nouns: ['scooter', 'trampoline', 'swing set', 'kids bike'],
        price: [2500, 50000],
      },
    },
    sellers: [
      { name: 'Kovačević Kids', city: 'Beograd' },
      { name: 'Simić Toys', city: 'Niš' },
      { name: 'Božić Games', city: 'Zrenjanin' },
      { name: 'Filipović Play', city: 'Kraljevo' },
    ],
  },
  Garden: {
    categories: {
      'Garden tools': {
        nouns: ['lawn mower', 'hedge trimmer', 'pruning shears', 'garden hose', 'leaf blower'],
        price: [900, 90000],
      },
      'Outdoor furniture': {
        nouns: ['garden chair', 'patio set', 'sun lounger', 'parasol', 'hammock'],
        price: [3000, 120000],
      },
    },
    sellers: [
      { name: 'Todorović Garden', city: 'Kragujevac' },
      { name: 'Mihajlović Green', city: 'Čačak' },
      { name: 'Obradović Yard', city: 'Novi Sad' },
      { name: 'Lukić Landscape', city: 'Subotica' },
    ],
  },
  'Pet supplies': {
    categories: {
      Dogs: { nouns: ['dog bed', 'dog leash', 'dog food', 'chew toy'], price: [400, 15000] },
      Cats: {
        nouns: ['cat tree', 'cat litter', 'cat food', 'scratching post'],
        price: [400, 20000],
      },
    },
    sellers: [
      { name: 'Stević Pets', city: 'Beograd' },
      { name: 'Tomić Paws', city: 'Niš' },
      { name: 'Zdravković Pet Shop', city: 'Kraljevo' },
      { name: 'Cvetković Animals', city: 'Zrenjanin' },
    ],
  },
}

export const colors = [
  'black',
  'white',
  'silver',
  'grey',
  'blue',
  'red',
  'green',
  'beige',
  'brown',
  'pink',
  'yellow',
  'navy',
]

export const materials = [
  'cotton',
  'linen',
  'wool',
  'leather',
  'polyester',
  'denim',
  'bamboo',
  'oak',
  'steel',
  'glass',
  'ceramic',
  'aluminium',
]
