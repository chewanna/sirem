import { NextResponse } from 'next/server'
import { driver } from '@/lib/neo4j'
import { getUserFromToken } from '@/lib/auth'

export async function POST(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const user = await getUserFromToken();
    if (user?.role !== 'ADMINISTRADOR') {
        return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
    }

    const id = (await params).id;
    const formData = await request.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
        return NextResponse.json({ error: 'No se envió ninguna foto' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const base64 = buffer.toString('base64');
    const foto_url = `data:${file.type};base64,${base64}`;

    const session = driver.session();
    try {
        await session.run(`
            MATCH (p:PersonalMilitar {id: $id})
            SET p.foto_url = $foto_url
        `, { id, foto_url });
        
        return NextResponse.json({ success: true, foto_url });
    } catch (error) {
        console.error('Error updating foto:', error);
        return NextResponse.json({ error: 'Error al guardar la foto' }, { status: 500 });
    } finally {
        await session.close();
    }
}

export async function DELETE(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const user = await getUserFromToken();
    if (user?.role !== 'ADMINISTRADOR') {
        return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
    }

    const id = (await params).id;
    const session = driver.session();
    try {
        await session.run(`
            MATCH (p:PersonalMilitar {id: $id})
            REMOVE p.foto_url
        `, { id });
        
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error deleting foto:', error);
        return NextResponse.json({ error: 'Error al eliminar la foto' }, { status: 500 });
    } finally {
        await session.close();
    }
}
