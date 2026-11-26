import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function ensureCategory(nombre: string) {
  const existing = await prisma.categorias.findFirst({
    where: { nombre, categoria_padre_id: null },
    select: { id: true },
  });

  if (existing) return existing;

  return prisma.categorias.create({
    data: { nombre },
    select: { id: true },
  });
}

async function main() {
  const bebidas = await ensureCategory('Bebidas');
  const platos = await ensureCategory('Platos fuertes');
  const postres = await ensureCategory('Postres');

  const productos = [
    {
      codigo_producto: 'BEB-COLA-355',
      nombre: 'Coca Cola',
      descripcion: 'Botella de 355 ml',
      precio: 10,
      categoria_id: bebidas.id,
    },
    {
      codigo_producto: 'BEB-LIMONADA',
      nombre: 'Limonada natural',
      descripcion: 'Con hielo y azúcar',
      precio: 12,
      categoria_id: bebidas.id,
    },
    {
      codigo_producto: 'PLA-POLLO-ASADO',
      nombre: 'Pollo asado',
      descripcion: 'Con arroz y ensalada',
      precio: 55,
      categoria_id: platos.id,
    },
    {
      codigo_producto: 'PLA-HAMBURGUESA',
      nombre: 'Hamburguesa',
      descripcion: 'Con papas fritas',
      precio: 45,
      categoria_id: platos.id,
    },
    {
      codigo_producto: 'POS-FLAN',
      nombre: 'Flan',
      descripcion: 'Flan casero',
      precio: 20,
      categoria_id: postres.id,
    },
  ];

  for (const producto of productos) {
    await prisma.productos.upsert({
      where: { codigo_producto: producto.codigo_producto },
      create: { ...producto, existencia: 20 },
      update: {},
    });
  }

  console.log('Seed completado sin borrar datos existentes');
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
