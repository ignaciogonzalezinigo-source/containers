import {
  Document,
  Font,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from '@react-pdf/renderer'
import React from 'react'
import { createClient } from '@/src/utils/supabase/server'

const VIDEO_EXTENSIONS = ['mp4', 'mov', 'avi', 'webm', 'mkv']

function isVideo(url: string) {
  const ext = url.split('.').pop()?.split('?')[0]?.toLowerCase()
  return ext ? VIDEO_EXTENSIONS.includes(ext) : false
}

Font.register({
  family: 'NotoSans',
  fonts: [
    {
      src: 'https://fonts.gstatic.com/s/notosans/v36/o-0IIpQlx3QUlC5A4PNb4j5Ba_2c7A.ttf',
      fontWeight: 400,
    },
    {
      src: 'https://fonts.gstatic.com/s/notosans/v36/o-0NIpQlx3QUlC5A4PNjXhFVadyBx2pqPIif.ttf',
      fontWeight: 700,
    },
  ],
})

const NAVY = '#002147'
const LIGHT_BG = '#f8fafc'
const BORDER = '#e5e7eb'
const GRAY = '#6b7280'
const LIGHT_TEXT = '#9ca3af'

const s = StyleSheet.create({
  page: {
    paddingTop: 0,
    paddingBottom: 56,
    paddingHorizontal: 0,
    fontFamily: 'NotoSans',
    backgroundColor: '#ffffff',
    fontSize: 10,
    color: '#1f2937',
  },
  header: {
    backgroundColor: NAVY,
    paddingVertical: 24,
    paddingHorizontal: 40,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 28,
  },
  logo: {
    width: 52,
    height: 52,
    borderRadius: 26,
    marginRight: 16,
  },
  headerTextGroup: {
    flexDirection: 'column',
  },
  headerLabel: {
    color: '#93c5fd',
    fontSize: 7,
    letterSpacing: 3,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 700,
  },
  headerSub: {
    color: '#bfdbfe',
    fontSize: 9,
    marginTop: 2,
  },
  body: {
    paddingHorizontal: 40,
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 24,
  },
  infoCard: {
    flex: 1,
    backgroundColor: LIGHT_BG,
    borderRadius: 6,
    padding: 12,
    border: `1pt solid ${BORDER}`,
    marginRight: 8,
  },
  infoCardLast: {
    marginRight: 0,
  },
  infoLabel: {
    fontSize: 7,
    color: GRAY,
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontWeight: 700,
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 10,
    color: NAVY,
    fontWeight: 700,
  },
  sectionTitle: {
    fontSize: 8,
    fontWeight: 700,
    color: GRAY,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 10,
    paddingBottom: 6,
    borderBottom: `1pt solid ${BORDER}`,
  },
  logItem: {
    backgroundColor: LIGHT_BG,
    borderRadius: 6,
    padding: 12,
    marginBottom: 8,
    border: `1pt solid ${BORDER}`,
  },
  logMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  logRole: {
    fontSize: 8,
    fontWeight: 700,
    color: NAVY,
    textTransform: 'capitalize',
    backgroundColor: '#dbeafe',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  logTime: {
    fontSize: 7,
    color: LIGHT_TEXT,
  },
  logText: {
    fontSize: 9,
    color: '#374151',
    lineHeight: 1.6,
  },
  logImage: {
    maxWidth: '100%',
    maxHeight: 220,
    borderRadius: 4,
    objectFit: 'contain',
  },
  videoBox: {
    backgroundColor: '#f3f4f6',
    borderRadius: 4,
    padding: 10,
    alignItems: 'center',
    border: `1pt solid ${BORDER}`,
  },
  videoText: {
    fontSize: 8,
    color: GRAY,
    fontStyle: 'italic',
  },
  emptyLogs: {
    textAlign: 'center',
    color: LIGHT_TEXT,
    fontSize: 9,
    paddingVertical: 20,
  },
  footer: {
    position: 'absolute',
    bottom: 20,
    left: 40,
    right: 40,
    borderTop: `1pt solid ${BORDER}`,
    paddingTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  footerText: {
    fontSize: 7,
    color: LIGHT_TEXT,
  },
})

type LogProfile = { role: string | null; avatar_url: string | null } | null

export async function generateReportBuffer(containerId: string): Promise<Buffer> {
  const supabase = await createClient()

  const { data: container } = await supabase
    .from('containers')
    .select('id, tracking_id, status, created_at')
    .eq('id', containerId)
    .single()

  if (!container) throw new Error('Contenedor no encontrado')

  const { data: logs } = await supabase
    .from('container_logs')
    .select('id, type, content, created_at, profiles(role, avatar_url)')
    .eq('container_id', containerId)
    .order('created_at', { ascending: true })

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
  const logoUrl = `${appUrl}/logo.png`

  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleDateString('es-MX', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })

  const fmtDateTime = (iso: string) =>
    new Date(iso).toLocaleString('es-MX', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })

  const reportDate = fmtDate(new Date().toISOString())
  const startDate = fmtDate(container.created_at)
  const statusLabel = container.status === 'completado' ? 'Completado' : 'En Proceso'

  const doc = (
    <Document
      title={`Reporte - ${container.tracking_id}`}
      author="Rich Marine Containers"
      creator="Rich Marine Containers"
    >
      <Page size="A4" style={s.page}>
        {/* ── Header ── */}
        <View style={s.header} fixed>
          <Image src={logoUrl} style={s.logo} />
          <View style={s.headerTextGroup}>
            <Text style={s.headerLabel}>Reporte tecnico</Text>
            <Text style={s.headerTitle}>Rich Marine Containers</Text>
            <Text style={s.headerSub}>Sistema de Gestion de Contenedores</Text>
          </View>
        </View>

        <View style={s.body}>
          {/* ── Info cards ── */}
          <View style={s.infoRow}>
            <View style={s.infoCard}>
              <Text style={s.infoLabel}>Tracking ID</Text>
              <Text style={s.infoValue}>{container.tracking_id}</Text>
            </View>
            <View style={s.infoCard}>
              <Text style={s.infoLabel}>Estado</Text>
              <Text style={s.infoValue}>{statusLabel}</Text>
            </View>
            <View style={s.infoCard}>
              <Text style={s.infoLabel}>Fecha de inicio</Text>
              <Text style={s.infoValue}>{startDate}</Text>
            </View>
            <View style={[s.infoCard, s.infoCardLast]}>
              <Text style={s.infoLabel}>Fecha del reporte</Text>
              <Text style={s.infoValue}>{reportDate}</Text>
            </View>
          </View>

          {/* ── Log history ── */}
          <Text style={s.sectionTitle}>
            Historial de registros — {logs?.length ?? 0} entradas
          </Text>

          {!logs || logs.length === 0 ? (
            <Text style={s.emptyLogs}>Sin registros en este contenedor.</Text>
          ) : (
            logs.map((log) => {
              const profile = log.profiles as LogProfile
              return (
                <View key={log.id} style={s.logItem} wrap={false}>
                  <View style={s.logMeta}>
                    <Text style={s.logRole}>{profile?.role ?? 'usuario'}</Text>
                    <Text style={s.logTime}>{fmtDateTime(log.created_at)}</Text>
                  </View>

                  {log.type === 'texto' ? (
                    <Text style={s.logText}>{log.content}</Text>
                  ) : isVideo(log.content) ? (
                    <View style={s.videoBox}>
                      <Text style={s.videoText}>[Video adjunto — ver en el panel de administracion]</Text>
                    </View>
                  ) : (
                    <Image src={log.content} style={s.logImage} />
                  )}
                </View>
              )
            })
          )}
        </View>

        {/* ── Footer ── */}
        <View style={s.footer} fixed>
          <Text style={s.footerText}>Rich Marine Containers · Sistema de Gestion</Text>
          <Text
            style={s.footerText}
            render={({ pageNumber, totalPages }) => `Pagina ${pageNumber} de ${totalPages}`}
          />
        </View>
      </Page>
    </Document>
  )

  return renderToBuffer(doc) as Promise<Buffer>
}
