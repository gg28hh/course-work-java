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

const PRODUCTS = [
    // HOME DECOR
    {
        name: 'Ceramic Vase Terra',
        description: 'Керамична ваза с изчистена форма и матова повърхност.',
        price: 12.78,
        stockQuantity: 15,
        imageUrl: 'https://images.pexels.com/photos/7663203/pexels-photo-7663203.jpeg?auto=compress&dpr=1&h=750&w=1260'
    },
    {
        name: 'Glass Vase Aura',
        description: 'Стъклена ваза с елегантен силует за свежи цветя.',
        price: 10.22,
        stockQuantity: 12,
        imageUrl: 'https://images.pexels.com/photos/6944986/pexels-photo-6944986.jpeg?auto=compress&cs=tinysrgb&dpr=1&h=750&w=1260'
    },
    {
        name: 'Decorative Tray Sand',
        description: 'Декоративен поднос в неутрален пясъчен цвят.',
        price: 11.75,
        stockQuantity: 8,
        additionalCategories: ['Kitchen & Dining'],
        imageUrl: 'https://images.pexels.com/photos/3756655/pexels-photo-3756655.jpeg?cs=srgb&dl=pexels-alexy-almond-3756655.jpg&fm=jpg'
    },
    {
        name: 'Candle Holder Luna',
        description: 'Минималистичен свещник за уютна атмосфера.',
        price: 7.66,
        stockQuantity: 20,
        additionalCategories: ['Fragrance & Ambience'],
        imageUrl: 'https://images.pexels.com/photos/28486210/pexels-photo-28486210.jpeg?cs=srgb&dl=pexels-kayaartsss-28486210.jpg&fm=jpg'
    },
    {
        name: 'Decorative Bowl Stone',
        description: 'Декоративна купа с каменна текстура.',
        price: 9.71,
        stockQuantity: 10,
        additionalCategories: ['Kitchen & Dining'],
        imageUrl: 'https://images.pexels.com/photos/14380628/pexels-photo-14380628.jpeg?cs=srgb&dl=pexels-qwirkiandco-14380628.jpg&fm=jpg'
    },
    {
        name: 'Photo Frame Minimal',
        description: 'Семпла рамка за снимки с модерен дизайн.',
        price: 6.64,
        stockQuantity: 18,
        imageUrl: 'https://images.pexels.com/photos/8533750/pexels-photo-8533750.jpeg?cs=srgb&dl=pexels-anna-nekrashevich-8533750.jpg&fm=jpg'
    },
    {
        name: 'Decorative Sculpture Arch',
        description: 'Абстрактна декоративна фигура за интериора.',
        price: 8.69,
        stockQuantity: 7,
        imageUrl: 'https://images.pexels.com/photos/14320924/pexels-photo-14320924.jpeg?cs=srgb&dl=pexels-mathilde-14320924.jpg&fm=jpg'
    },
    {
        name: 'Round Wall Mirror',
        description: 'Кръгло огледало с изчистена рамка.',
        price: 17.89,
        stockQuantity: 5,
        imageUrl: 'https://images.pexels.com/photos/22028871/pexels-photo-22028871.jpeg?cs=srgb&dl=pexels-tugce-arslan-guney-213773460-22028871.jpg&fm=jpg'
    },

    // HOME TEXTILES
    {
        name: 'Bouclé Cushion',
        description: 'Мека декоративна възглавница с релефна текстура.',
        price: 12.78,
        stockQuantity: 14,
        imageUrl: 'https://images.pexels.com/photos/8762876/pexels-photo-8762876.jpeg?cs=srgb&dl=pexels-ron-lach-8762876.jpg&fm=jpg'
    },
    {
        name: 'Linen Cushion Cover',
        description: 'Калъфка за възглавница от ленена материя.',
        price: 6.64,
        stockQuantity: 25,
        imageUrl: 'https://images.pexels.com/photos/15758184/pexels-photo-15758184.jpeg?cs=srgb&dl=pexels-marek-hrnciarik-392996040-15758184.jpg&fm=jpg'
    },
    {
        name: 'Cozy Knitted Throw',
        description: 'Плетено одеяло за диван или легло.',
        price: 20.45,
        stockQuantity: 9,
        imageUrl: 'https://images.pexels.com/photos/14642652/pexels-photo-14642652.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1'
    },
    {
        name: 'Soft Bed Cover',
        description: 'Меко покривало за легло в неутрален цвят.',
        price: 25.56,
        stockQuantity: 6,
        imageUrl: 'https://images.pexels.com/photos/19743612/pexels-photo-19743612.jpeg?cs=srgb&dl=pexels-javierbalseiro-19743612.jpg&fm=jpg'
    },
    {
        name: 'Cotton Bedding Set',
        description: 'Комплект спално бельо от памучна материя.',
        price: 30.67,
        stockQuantity: 8,
        imageUrl: 'https://images.pexels.com/photos/6123227/pexels-photo-6123227.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1'
    },
    {
        name: 'Soft Area Rug',
        description: 'Малък декоративен килим за спалня или хол.',
        price: 17.89,
        stockQuantity: 11,
        imageUrl: 'https://images.pexels.com/photos/28390196/pexels-photo-28390196.jpeg?cs=srgb&dl=pexels-enginakyurt-28390196.jpg&fm=jpg'
    },
    {
        name: 'Natural Tablecloth',
        description: 'Покривка за маса с естествена текстура.',
        price: 11.75,
        stockQuantity: 13,
        imageUrl: 'https://images.pexels.com/photos/4268526/pexels-photo-4268526.jpeg?cs=srgb&dl=pexels-cottonbro-4268526.jpg&fm=jpg'
    },
    {
        name: 'Kitchen Towel Set',
        description: 'Комплект кухненски кърпи за ежедневна употреба.',
        price: 7.66,
        stockQuantity: 22,
        additionalCategories: ['Kitchen & Dining'],
        imageUrl: 'https://images.pexels.com/photos/8998018/pexels-photo-8998018.jpeg?cs=srgb&dl=pexels-pnw-prod-8998018.jpg&fm=jpg'
    },

    // KITCHEN & DINING
    {
        name: 'Nordic Ceramic Mug',
        description: 'Керамична чаша с минималистичен дизайн.',
        price: 5.11,
        stockQuantity: 30,
        imageUrl: 'https://images.pexels.com/photos/7303842/pexels-photo-7303842.jpeg?cs=srgb&dl=pexels-cup-of-couple-7303842.jpg&fm=jpg'
    },
    {
        name: 'Stoneware Dinner Set',
        description: 'Комплект керамични чинии за сервиране.',
        price: 17.89,
        stockQuantity: 10,
        imageUrl: 'https://images.pexels.com/photos/30859052/pexels-photo-30859052.jpeg?cs=srgb&dl=pexels-thomas-parker-1272388137-30859052.jpg&fm=jpg'
    },
    {
        name: 'Olive Serving Bowl',
        description: 'Декоративна купа за сервиране на храна.',
        price: 8.69,
        stockQuantity: 16,
        imageUrl: 'https://images.pexels.com/photos/18376913/pexels-photo-18376913.jpeg?cs=srgb&dl=pexels-s-bat-trang-108848915-18376913.jpg&fm=jpg'
    },
    {
        name: 'Clear Glass Set',
        description: 'Комплект елегантни стъклени чаши.',
        price: 10.22,
        stockQuantity: 18,
        imageUrl: 'https://images.pexels.com/photos/30925499/pexels-photo-30925499.jpeg?cs=srgb&dl=pexels-electra-studio-32883186-30925499.jpg&fm=jpg'
    },
    {
        name: 'Clear Glass Carafe',
        description: 'Стъклена кана за вода и напитки.',
        price: 12.78,
        stockQuantity: 9,
        imageUrl: 'https://images.pexels.com/photos/8183769/pexels-photo-8183769.jpeg?cs=srgb&dl=pexels-ly-45419102-8183769.jpg&fm=jpg'
    },
    {
        name: 'Wooden Serving Board',
        description: 'Дървена дъска за сервиране на храна.',
        price: 9.71,
        stockQuantity: 12,
        imageUrl: 'https://images.pexels.com/photos/8471684/pexels-photo-8471684.jpeg?cs=srgb&dl=pexels-cup-of-couple-8471684.jpg&fm=jpg'
    },
    {
        name: 'Ceramic Bowl Set',
        description: 'Комплект малки керамични купички.',
        price: 11.24,
        stockQuantity: 14,
        imageUrl: 'https://images.pexels.com/photos/3847467/pexels-photo-3847467.jpeg?cs=srgb&dl=pexels-readymade-3847467.jpg&fm=jpg'
    },
    {
        name: 'Salt & Pepper Set',
        description: 'Комплект солница и пиперница.',
        price: 6.64,
        stockQuantity: 20,
        imageUrl: 'https://images.pexels.com/photos/7140277/pexels-photo-7140277.jpeg?cs=srgb&dl=pexels-filirovska-7140277.jpg&fm=jpg'
    },

    // BATHROOM ACCESSORIES
    {
        name: 'Stone Soap Dispenser',
        description: 'Дозатор за течен сапун с каменна визия.',
        price: 8.69,
        stockQuantity: 15,
        imageUrl: 'https://images.pexels.com/photos/15852131/pexels-photo-15852131/free-photo-of-bathroom-accessories.jpeg?auto=compress&dpr=1&h=750&w=1260'
    },
    {
        name: 'Pure Toothbrush Holder',
        description: 'Поставка за четки за зъби с изчистен дизайн.',
        price: 6.64,
        stockQuantity: 18,
        imageUrl: 'https://images.pexels.com/photos/4202926/pexels-photo-4202926.jpeg?cs=srgb&dl=pexels-karola-g-4202926.jpg&fm=jpg'
    },
    {
        name: 'Ceramic Soap Dish',
        description: 'Керамична сапунерка за баня.',
        price: 5.11,
        stockQuantity: 21,
        imageUrl: 'https://images.pexels.com/photos/7055168/pexels-photo-7055168.jpeg?auto=compress&cs=tinysrgb&w=940'
    },
    {
        name: 'Cotton Towel Set',
        description: 'Комплект меки хавлиени кърпи.',
        price: 15.33,
        stockQuantity: 12,
        imageUrl: 'https://images.pexels.com/photos/4210372/pexels-photo-4210372.jpeg?cs=srgb&dl=pexels-karola-g-4210372.jpg&fm=jpg'
    },
    {
        name: 'Bathroom Tumbler',
        description: 'Чаша за баня за четки и аксесоари.',
        price: 4.60,
        stockQuantity: 20,
        imageUrl: 'https://images.pexels.com/photos/36156422/pexels-photo-36156422.jpeg?cs=srgb&dl=pexels-heytam-36156422.jpg&fm=jpg'
    },
    {
        name: 'Cosmetic Organizer',
        description: 'Органайзер за козметика и малки принадлежности.',
        price: 10.22,
        stockQuantity: 8,
        imageUrl: 'https://images.pexels.com/photos/4202321/pexels-photo-4202321.jpeg?cs=srgb&dl=pexels-karola-g-4202321.jpg&fm=jpg'
    },
    {
        name: 'Minimal Bathroom Bin',
        description: 'Компактно кошче за баня.',
        price: 12.78,
        stockQuantity: 7,
        imageUrl: 'https://images.pexels.com/photos/6632869/pexels-photo-6632869.jpeg?auto=compress&cs=tinysrgb&w=940'
    },

    // FRAGRANCE & AMBIENCE
    {
        name: 'Vanilla Scented Candle',
        description: 'Ароматна свещ с нежен ванилов аромат.',
        price: 7.66,
        stockQuantity: 25,
        additionalCategories: ['Home Decor'],
        imageUrl: 'https://images.pexels.com/photos/7004676/pexels-photo-7004676.jpeg?cs=srgb&dl=pexels-vie-studio-7004676.jpg&fm=jpg'
    },
    {
        name: 'Amber Scented Candle',
        description: 'Ароматна свещ с топъл кехлибарен аромат.',
        price: 8.69,
        stockQuantity: 17,
        imageUrl: 'https://images.pexels.com/photos/7826245/pexels-photo-7826245.jpeg?cs=srgb&dl=pexels-janella-mendoza-10236719-7826245.jpg&fm=jpg'
    },
    {
        name: 'Sandalwood Reed Diffuser',
        description: 'Ароматен дифузер със сандалово дърво.',
        price: 12.78,
        stockQuantity: 10,
        imageUrl: 'https://images.pexels.com/photos/7795656/pexels-photo-7795656.jpeg?auto=compress&dpr=1&h=750&w=1260'
    },
    {
        name: 'Fresh Linen Diffuser',
        description: 'Дифузер със свеж аромат на чисто бельо.',
        price: 10.22,
        stockQuantity: 13,
        imageUrl: 'https://images.pexels.com/photos/6801190/pexels-photo-6801190.jpeg?cs=srgb&dl=pexels-artempodrez-6801190.jpg&fm=jpg'
    },
    {
        name: 'Room Fragrance Spray',
        description: 'Ароматизатор за освежаване на помещения.',
        price: 6.64,
        stockQuantity: 19,
        imageUrl: 'https://images.pexels.com/photos/7795823/pexels-photo-7795823.jpeg?cs=srgb&dl=pexels-alesiakozik-7795823.jpg&fm=jpg'
    },
    {
        name: 'White Artificial Flowers',
        description: 'Декоративни изкуствени цветя в бял цвят.',
        price: 9.71,
        stockQuantity: 11,
        imageUrl: 'https://images.pexels.com/photos/13907998/pexels-photo-13907998.jpeg?cs=srgb&dl=pexels-nurgul-kelebek-83496198-13907998.jpg&fm=jpg'
    },
    {
        name: 'Decorative Dried Branches',
        description: 'Декоративни сухи клонки за ваза.',
        price: 7.66,
        stockQuantity: 8,
        imageUrl: 'https://images.pexels.com/photos/8167283/pexels-photo-8167283.jpeg?cs=srgb&dl=pexels-daria-liudnaya-8167283.jpg&fm=jpg'
    }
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
            'Тази операция създава категории и продукти и обновява изображенията им. ' +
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

    // Validate image URLs before making API requests.
    for (const product of PRODUCTS) {
        if (
            typeof product.imageUrl !== 'string' ||
            !product.imageUrl.startsWith('https://images.pexels.com/')
        ) {
            throw new Error(
                `Невалиден или липсващ Pexels imageUrl за "${product.name}".`
            );
        }
    }

    const categoryIds = new Map();

    let createdCategories = 0;
    let skippedCategories = 0;
    let createdProducts = 0;
    let updatedProducts = 0;
    let unchangedProducts = 0;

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

    // STEP 2: Create products or update their images
    console.log('\n--- ПРОДУКТИ ---');

    const productGroups = [
        ['Home Decor', PRODUCTS.slice(0, 8)],
        ['Home Textiles', PRODUCTS.slice(8, 16)],
        ['Kitchen & Dining', PRODUCTS.slice(16, 24)],
        ['Bathroom Accessories', PRODUCTS.slice(24, 31)],
        ['Fragrance & Ambience', PRODUCTS.slice(31, 38)]
    ];

    for (const [primaryCategory, productList] of productGroups) {
        console.log(`\n${primaryCategory}:`);

        for (const product of productList) {
            const {
                name,
                description,
                price,
                stockQuantity,
                additionalCategories = [],
                imageUrl
            } = product;

            const existing = await findProduct(name);

            if (existing) {
                if (existing.imageUrl === imageUrl) {
                    unchangedProducts++;

                    console.log(
                        `  Без промяна: ${existing.name} (ID: ${existing.id})`
                    );

                    continue;
                }

                const updatedProduct = await request(
                    `/product/${existing.id}/image`,
                    {
                        method: 'PATCH',
                        body: { imageUrl }
                    }
                );

                updatedProducts++;

                console.log(
                    `  Обновено изображение: ${updatedProduct.name} (ID: ${updatedProduct.id})`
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
                imageUrl,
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
        (total, product) =>
            total + 1 + (product.additionalCategories?.length ?? 0),
        0
    );

    console.log('\n====================================');
    console.log('РЕЗУЛТАТ ОТ ЗАРЕЖДАНЕТО');
    console.log('====================================');
    console.log(`Създадени категории: ${createdCategories}`);
    console.log(`Съществуващи категории: ${skippedCategories}`);
    console.log(`Създадени продукти: ${createdProducts}`);
    console.log(`Обновени изображения: ${updatedProducts}`);
    console.log(`Вече актуални изображения: ${unchangedProducts}`);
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