CREATE TABLE IF NOT EXISTS conversaciones_ia (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    titulo VARCHAR(120) NOT NULL,
    solucion JSONB NOT NULL,
    consulta TEXT,
    imagen BYTEA,
    tipo_imagen VARCHAR(20),
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS mensajes_ia (
    id SERIAL PRIMARY KEY,
    conversacion_id INTEGER NOT NULL REFERENCES conversaciones_ia(id) ON DELETE CASCADE,
    rol VARCHAR(10) NOT NULL CHECK (rol IN ('usuario', 'ia')),
    texto TEXT NOT NULL,
    paso SMALLINT,
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_conversaciones_ia_usuario ON conversaciones_ia(usuario_id, fecha_actualizacion DESC);
CREATE INDEX IF NOT EXISTS idx_mensajes_ia_conversacion ON mensajes_ia(conversacion_id, id);

ALTER TABLE conversaciones_ia ADD COLUMN IF NOT EXISTS consulta TEXT;
ALTER TABLE conversaciones_ia ALTER COLUMN imagen DROP NOT NULL;
ALTER TABLE conversaciones_ia ALTER COLUMN tipo_imagen DROP NOT NULL;
