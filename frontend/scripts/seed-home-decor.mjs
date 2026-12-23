
const API_ORIGIN = 'http://127.0.0.1:8080';

const CATEGORIES = [
    {
        name: 'Home Decor',
        description: 'Декорация и декоративни аксесоари за дома.'
    },
    {
        name: 'Home Textiles',
        description: 'Домашен текстил за спалнята, хола и кухнята.'
    },
    {
        name: 'Kitchen & Dining',
        description: 'Продукти и аксесоари за кухнята и трапезарията.'
    },
    {
        name: 'Bathroom Accessories',
        description: 'Практични и декоративни аксесоари за банята.'
    },
    {
        name: 'Fragrance & Ambience',
        description: 'Аромати и декоративни продукти за уютна атмосфера.'
    }
];

// [name, description, price, stockQuantity, additionalCategories]
const PRODUCTS = [
    // HOME DECOR
    ['Ceramic Vase Terra', 'Керамична ваза с изчистена форма и матова повърхност.', 12.78, 15],
    ['Glass Vase Aura', 'Стъклена ваза с елегантен силует за свежи цветя.', 10.22, 12],
    ['Decorative Tray Sand', 'Декоративен поднос в неутрален пясъчен цвят.', 11.75, 8, ['Kitchen & Dining']],
    ['Candle Holder Luna', 'Минималистичен свещник за уютна атмосфера.', 7.66, 20, ['Fragrance & Ambience']],
    ['Decorative Bowl Stone', 'Декоративна купа с каменна текстура.', 9.71, 10, ['Kitchen & Dining']],
    ['Photo Frame Minimal', 'Семпла рамка за снимки с модерен дизайн.', 6.64, 18],
    ['Decorative Sculpture Arch', 'Абстрактна декоративна фигура за интериора.', 8.69, 7],
    ['Round Wall Mirror', 'Кръгло огледало с изчистена рамка.', 17.89, 5],

    // HOME TEXTILES
    ['Bouclé Cushion', 'Мека декоративна възглавница с релефна текстура.', 12.78, 14],
    ['Linen Cushion Cover', 'Калъфка за възглавница от ленена материя.', 6.64, 25],
    ['Cozy Knitted Throw', 'Плетено одеяло за диван или легло.', 20.45, 9],
    ['Soft Bed Cover', 'Меко покривало за легло в неутрален цвят.', 25.56, 6],
    ['Cotton Bedding Set', 'Комплект спално бельо от памучна материя.', 30.67, 8],
    ['Soft Area Rug', 'Малък декоративен килим за спалня или хол.', 17.89, 11],
    ['Natural Tablecloth', 'Покривка за маса с естествена текстура.', 11.75, 13],
    ['Kitchen Towel Set', 'Комплект кухненски кърпи за ежедневна употреба.', 7.66, 22, ['Kitchen & Dining']],

    // KITCHEN & DINING
    ['Nordic Ceramic Mug', 'Керамична чаша с минималистичен дизайн.', 5.11, 30],
    ['Stoneware Dinner Set', 'Комплект керамични чинии за сервиране.', 17.89, 10],
    ['Olive Serving Bowl', 'Декоративна купа за сервиране на храна.', 8.69, 16],
    ['Clear Glass Set', 'Комплект елегантни стъклени чаши.', 10.22, 18],
    ['Clear Glass Carafe', 'Стъклена кана за вода и напитки.', 12.78, 9],
    ['Wooden Serving Board', 'Дървена дъска за сервиране на храна.', 9.71, 12],
    ['Ceramic Bowl Set', 'Комплект малки керамични купички.', 11.24, 14],
    ['Salt & Pepper Set', 'Комплект солница и пиперница.', 6.64, 20],

    // BATHROOM ACCESSORIES
    ['Stone Soap Dispenser', 'Дозатор за течен сапун с каменна визия.', 8.69, 15],
    ['Pure Toothbrush Holder', 'Поставка за четки за зъби с изчистен дизайн.', 6.64, 18],
    ['Ceramic Soap Dish', 'Керамична сапунерка за баня.', 5.11, 21],
    ['Cotton Towel Set', 'Комплект меки хавлиени кърпи.', 15.33, 12],
    ['Bathroom Tumbler', 'Чаша за баня за четки и аксесоари.', 4.60, 20],
    ['Cosmetic Organizer', 'Органайзер за козметика и малки принадлежности.', 10.22, 8],
    ['Minimal Bathroom Bin', 'Компактно кошче за баня.', 12.78, 7],

    // FRAGRANCE & AMBIENCE
    ['Vanilla Scented Candle', 'Ароматна свещ с нежен ванилов аромат.', 7.66, 25, ['Home Decor']],
    ['Amber Scented Candle', 'Ароматна свещ с топъл кехлибарен аромат.', 8.69, 17],
    ['Sandalwood Reed Diffuser', 'Ароматен дифузер със сандалово дърво.', 12.78, 10],
    ['Fresh Linen Diffuser', 'Дифузер със свеж аромат на чисто бельо.', 10.22, 13],
    ['Room Fragrance Spray', 'Ароматизатор за освежаване на помещения.', 6.64, 19],
    ['White Artificial Flowers', 'Декоративни изкуствени цветя в бял цвят.', 9.71, 11],
    ['Decorative Dried Branches', 'Декоративни сухи клонки за ваза.', 7.66, 8]
];

async function request(path, { method = 'GET', body } = {}) {
    let response;

    try {
        response = await fetch(new URL(path, API_ORIGIN), {
            method,
            headers: {
                Accept: 'application/json',
                ...(body === undefined
                    ? {}
                    : { 'Content-Type': 'application/json' })
            },
            ...(body === undefined
                ? {}
                : { body: JSON.stringify(body) })
        });
    } catch (error) {
        throw new Error(
            `Не може да се достигне backend-ът на ${API_ORIGIN}. Стартирай Spring Boot първо.`,
            { cause: error }
        );
    }

    const text = await response.text();

    let data = null;

    if (text.trim()) {
        try {
            data = JSON.parse(text);
        } catch {
            throw new Error(
                `Backend-ът върна невалиден JSON (${response.status}).`
            );
        }
    }

    if (!response.ok) {
        const reason =
            typeof data?.message === 'string'
                ? `: ${data.message}`
                : '';

        throw new Error(
            `${method} ${path} failed with HTTP ${response.status}${reason}`
        );
    }

    return data;
}

async function findCategory(name) {
    const query = new URLSearchParams({
        name,
        page: '0',
        size: '100',
        sortBy: 'name',
        direction: 'asc'
    });

    const page = await request(`/categories?${query}`);

    if (!Array.isArray(page?.categories)) {
        throw new Error(
            'GET /categories returned an unexpected response shape.'
        );
    }

    const matches = page.categories.filter(
        category => category.name === name
    );

    if (matches.length > 1) {
        throw new Error(`Повече от една категория с име "${name}".`);
    }

    return matches[0] ?? null;
}

async function findProduct(name) {
    const query = new URLSearchParams({
        name,
        page: '0',
        size: '100',
        sortBy: 'name',
        direction: 'asc'
    });

    const page = await request(`/products?${query}`);

    if (!Array.isArray(page?.products)) {
        throw new Error(
            'GET /products returned an unexpected response shape.'
        );
    }

    const matches = page.products.filter(
        product => product.name === name
    );

    if (matches.length > 1) {
        throw new Error(`Повече от един продукт с име "${name}".`);
    }

    return matches[0] ?? null;
}

async function seedHomeDecorCatalog() {
    if (!process.argv.includes('--confirm')) {
        console.error(
            'Тази операция създава категории и продукти в локалната база. ' +
            'Използвай --confirm, за да продължиш.'
        );
        process.exitCode = 1;
        return;
    }

    console.log('====================================');
    console.log('ЗАРЕЖДАНЕ НА HOME DECOR КАТАЛОГ');
    console.log('====================================\n');

    console.log(`Проверка: ${CATEGORIES.length} категории.`);
    console.log(`Проверка: ${PRODUCTS.length} продукта.\n`);

    if (CATEGORIES.length !== 5 || PRODUCTS.length !== 38) {
        throw new Error('Невалиден брой категории или продукти в скрипта.');
    }

    const categoryIds = new Map();

    let createdCategories = 0;
    let skippedCategories = 0;
    let createdProducts = 0;
    let skippedProducts = 0;

    // STEP 1: Create or find categories
    console.log('--- КАТЕГОРИИ ---');

    for (const category of CATEGORIES) {
        let savedCategory = await findCategory(category.name);

        if (savedCategory) {
            skippedCategories++;

            console.log(
                `Съществува: ${savedCategory.name} (ID: ${savedCategory.id})`
            );
        } else {
            savedCategory = await request('/category', {
                method: 'POST',
                body: category
            });

            createdCategories++;

            console.log(
                `Създадена: ${savedCategory.name} (ID: ${savedCategory.id})`
            );
        }

        if (savedCategory?.id == null) {
            throw new Error(
                `Не е получено ID за категорията "${category.name}".`
            );
        }

        categoryIds.set(category.name, savedCategory.id);
    }

    // STEP 2: Create products
    console.log('\n--- ПРОДУКТИ ---');

    for (const [
        primaryCategory,
        productList
    ] of [
        ['Home Decor', PRODUCTS.slice(0, 8)],
        ['Home Textiles', PRODUCTS.slice(8, 16)],
        ['Kitchen & Dining', PRODUCTS.slice(16, 24)],
        ['Bathroom Accessories', PRODUCTS.slice(24, 31)],
        ['Fragrance & Ambience', PRODUCTS.slice(31, 38)]
    ]) {
        console.log(`\n${primaryCategory}:`);

        for (const product of productList) {
            const [
                name,
                description,
                price,
                stockQuantity,
                additionalCategories = []
            ] = product;

            const existing = await findProduct(name);

            if (existing) {
                skippedProducts++;

                console.log(
                    `  Съществува: ${existing.name} (ID: ${existing.id})`
                );

                continue;
            }

            const allCategoryNames = [
                primaryCategory,
                ...additionalCategories
            ];

            const categoryReferences = allCategoryNames.map(
                categoryName => {
                    const id = categoryIds.get(categoryName);

                    if (id == null) {
                        throw new Error(
                            `Не е намерено ID за категория "${categoryName}".`
                        );
                    }

                    return { id };
                }
            );

            const productBody = {
                name,
                description,
                price,
                stockQuantity,
                categories: categoryReferences
            };

            const savedProduct = await request('/product', {
                method: 'POST',
                body: productBody
            });

            if (savedProduct?.id == null) {
                throw new Error(
                    `API не върна ID за продукта "${name}".`
                );
            }

            createdProducts++;

            console.log(
                `  Създаден: ${savedProduct.name} (ID: ${savedProduct.id})`
            );
        }
    }

    // STEP 3: Summary
    const expectedRelationships = PRODUCTS.reduce(
        (total, product) => total + 1 + (product[4]?.length ?? 0),
        0
    );

    console.log('\n====================================');
    console.log('РЕЗУЛТАТ ОТ ЗАРЕЖДАНЕТО');
    console.log('====================================');
    console.log(`Създадени категории: ${createdCategories}`);
    console.log(`Съществуващи категории: ${skippedCategories}`);
    console.log(`Създадени продукти: ${createdProducts}`);
    console.log(`Съществуващи продукти: ${skippedProducts}`);
    console.log(`Очаквани връзки в product_categories: ${expectedRelationships}`);
    console.log('====================================');

    console.log('\nЗареждането приключи.');
    console.log('Потребители, колички и поръчки не са променяни.');
}

seedHomeDecorCatalog().catch(error => {
    console.error('\nГРЕШКА ПРИ ЗАРЕЖДАНЕТО:');
    console.error(error.message);
    process.exitCode = 1;
});
