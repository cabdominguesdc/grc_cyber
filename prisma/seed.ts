import "dotenv/config"
import { PrismaClient } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import bcrypt from "bcryptjs"

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

async function main() {
  console.log("🌱 Seeding database...")

  // ── FRAMEWORKS ──────────────────────────────────────────────────────────────

  const iso27001 = await prisma.complianceFramework.upsert({
    where: { code: "ISO-27001" },
    update: {},
    create: {
      code: "ISO-27001",
      name: "ISO/IEC 27001:2022",
      version: "2022",
      description: "Sistema de Gestão de Segurança da Informação (SGSI)",
      publisher: "ISO/IEC",
    },
  })

  const nis2 = await prisma.complianceFramework.upsert({
    where: { code: "NIS2" },
    update: {},
    create: {
      code: "NIS2",
      name: "Diretiva NIS2",
      version: "2022/2555",
      description: "Diretiva relativa a medidas destinadas a garantir um elevado nível comum de cibersegurança na União Europeia",
      publisher: "Parlamento Europeu",
    },
  })

  const qnrcs = await prisma.complianceFramework.upsert({
    where: { code: "QNRCS" },
    update: {},
    create: {
      code: "QNRCS",
      name: "QNRCS — Quadro Nacional de Referência para a Cibersegurança",
      version: "1.0",
      description: "Referencial nacional de cibersegurança baseado no NIST CSF adaptado ao contexto português",
      publisher: "CNCS / Portugal",
    },
  })

  const smd = await prisma.complianceFramework.upsert({
    where: { code: "SMD" },
    update: {},
    create: {
      code: "SMD",
      name: "Selo de Maturidade Digital",
      version: "2.0",
      description: "Modelo de avaliação de maturidade digital para entidades públicas portuguesas",
      publisher: "AMA / Portugal",
    },
  })

  // ── ISO 27001:2022 DOMAINS & CONTROLS ────────────────────────────────────────

  const domains27001 = [
    { code: "4", name: "Contexto da Organização", controls: [
      { code: "4.1", title: "Compreensão da organização e do seu contexto" },
      { code: "4.2", title: "Compreensão das necessidades e expectativas das partes interessadas" },
      { code: "4.3", title: "Determinação do âmbito do SGSI" },
      { code: "4.4", title: "Sistema de Gestão de Segurança da Informação" },
    ]},
    { code: "5", name: "Liderança", controls: [
      { code: "5.1", title: "Liderança e comprometimento" },
      { code: "5.2", title: "Política de segurança da informação" },
      { code: "5.3", title: "Funções, responsabilidades e autoridades organizacionais" },
    ]},
    { code: "6", name: "Planeamento", controls: [
      { code: "6.1", title: "Ações para tratar riscos e oportunidades" },
      { code: "6.1.2", title: "Avaliação do risco de segurança da informação" },
      { code: "6.1.3", title: "Tratamento do risco de segurança da informação" },
      { code: "6.2", title: "Objetivos de segurança da informação e planeamento para os atingir" },
      { code: "6.3", title: "Planeamento de alterações" },
    ]},
    { code: "7", name: "Suporte", controls: [
      { code: "7.1", title: "Recursos" },
      { code: "7.2", title: "Competência" },
      { code: "7.3", title: "Consciencialização" },
      { code: "7.4", title: "Comunicação" },
      { code: "7.5", title: "Informação documentada" },
    ]},
    { code: "8", name: "Operação", controls: [
      { code: "8.1", title: "Planeamento e controlo operacional" },
      { code: "8.2", title: "Avaliação do risco de segurança da informação" },
      { code: "8.3", title: "Tratamento do risco de segurança da informação" },
    ]},
    { code: "9", name: "Avaliação do Desempenho", controls: [
      { code: "9.1", title: "Monitorização, medição, análise e avaliação" },
      { code: "9.2", title: "Auditoria interna" },
      { code: "9.3", title: "Revisão pela gestão" },
    ]},
    { code: "10", name: "Melhoria", controls: [
      { code: "10.1", title: "Melhoria contínua" },
      { code: "10.2", title: "Não conformidade e ação corretiva" },
    ]},
    { code: "A.5", name: "Controlos Organizacionais", controls: [
      { code: "A.5.1", title: "Políticas para a segurança da informação" },
      { code: "A.5.2", title: "Funções e responsabilidades de segurança da informação" },
      { code: "A.5.3", title: "Segregação de funções" },
      { code: "A.5.7", title: "Informação de ameaças" },
      { code: "A.5.9", title: "Inventário de informação e outros ativos associados" },
      { code: "A.5.10", title: "Utilização aceitável de informação e outros ativos associados" },
      { code: "A.5.12", title: "Classificação da informação" },
      { code: "A.5.14", title: "Transferência de informação" },
      { code: "A.5.19", title: "Segurança da informação nas relações com fornecedores" },
      { code: "A.5.23", title: "Segurança da informação para utilização de serviços na nuvem" },
      { code: "A.5.24", title: "Planeamento e preparação da gestão de incidentes de SI" },
      { code: "A.5.25", title: "Avaliação e decisão sobre eventos de SI" },
      { code: "A.5.26", title: "Resposta a incidentes de segurança da informação" },
      { code: "A.5.29", title: "Segurança da informação durante a disrupção" },
      { code: "A.5.30", title: "Prontidão de TIC para continuidade de negócio" },
      { code: "A.5.33", title: "Proteção de registos" },
      { code: "A.5.34", title: "Privacidade e proteção de informação de identificação pessoal" },
      { code: "A.5.35", title: "Revisão independente da segurança da informação" },
      { code: "A.5.36", title: "Conformidade com políticas, regras e normas de SI" },
      { code: "A.5.37", title: "Procedimentos de operação documentados" },
    ]},
    { code: "A.6", name: "Controlos de Pessoas", controls: [
      { code: "A.6.1", title: "Rastreio" },
      { code: "A.6.2", title: "Termos e condições de emprego" },
      { code: "A.6.3", title: "Consciencialização, educação e formação em SI" },
      { code: "A.6.4", title: "Processo disciplinar" },
      { code: "A.6.5", title: "Responsabilidades após cessação ou mudança de emprego" },
      { code: "A.6.6", title: "Acordos de confidencialidade ou não divulgação" },
      { code: "A.6.7", title: "Trabalho remoto" },
      { code: "A.6.8", title: "Reporte de eventos de SI" },
    ]},
    { code: "A.7", name: "Controlos Físicos", controls: [
      { code: "A.7.1", title: "Perímetros de segurança física" },
      { code: "A.7.2", title: "Entrada física" },
      { code: "A.7.3", title: "Segurança de escritórios, salas e instalações" },
      { code: "A.7.4", title: "Monitorização da segurança física" },
      { code: "A.7.5", title: "Proteção contra ameaças físicas e ambientais" },
      { code: "A.7.6", title: "Trabalho em áreas de segurança" },
      { code: "A.7.7", title: "Política de secretária e ecrã limpos" },
      { code: "A.7.8", title: "Posicionamento e proteção de equipamento" },
      { code: "A.7.9", title: "Segurança de ativos fora das instalações" },
      { code: "A.7.10", title: "Suportes de armazenamento" },
      { code: "A.7.11", title: "Utilitários de suporte" },
      { code: "A.7.12", title: "Segurança do cabeamento" },
      { code: "A.7.13", title: "Manutenção de equipamento" },
      { code: "A.7.14", title: "Eliminação segura ou reutilização de equipamento" },
    ]},
    { code: "A.8", name: "Controlos Tecnológicos", controls: [
      { code: "A.8.1", title: "Dispositivos endpoint do utilizador" },
      { code: "A.8.2", title: "Privilégios de acesso privilegiados" },
      { code: "A.8.3", title: "Restrição de acesso a informação" },
      { code: "A.8.4", title: "Acesso ao código fonte" },
      { code: "A.8.5", title: "Autenticação segura" },
      { code: "A.8.6", title: "Gestão de capacidade" },
      { code: "A.8.7", title: "Proteção contra malware" },
      { code: "A.8.8", title: "Gestão de vulnerabilidades técnicas" },
      { code: "A.8.9", title: "Gestão da configuração" },
      { code: "A.8.10", title: "Eliminação de informação" },
      { code: "A.8.11", title: "Mascaramento de dados" },
      { code: "A.8.12", title: "Prevenção de fuga de dados" },
      { code: "A.8.13", title: "Cópia de segurança de informação" },
      { code: "A.8.14", title: "Redundância de instalações de processamento de informação" },
      { code: "A.8.15", title: "Registo de eventos (logging)" },
      { code: "A.8.16", title: "Atividades de monitorização" },
      { code: "A.8.17", title: "Sincronização de relógio" },
      { code: "A.8.18", title: "Utilização de programas utilitários privilegiados" },
      { code: "A.8.19", title: "Instalação de software em sistemas operacionais" },
      { code: "A.8.20", title: "Segurança de redes" },
      { code: "A.8.21", title: "Segurança dos serviços de rede" },
      { code: "A.8.22", title: "Segregação de redes" },
      { code: "A.8.23", title: "Filtragem Web" },
      { code: "A.8.24", title: "Utilização de criptografia" },
      { code: "A.8.25", title: "Ciclo de vida de desenvolvimento seguro" },
      { code: "A.8.26", title: "Requisitos de segurança de aplicações" },
      { code: "A.8.27", title: "Arquitetura segura de sistemas e princípios de engenharia" },
      { code: "A.8.28", title: "Codificação segura" },
      { code: "A.8.29", title: "Testes de segurança em desenvolvimento e aceitação" },
      { code: "A.8.30", title: "Desenvolvimento externalizado" },
      { code: "A.8.31", title: "Separação dos ambientes de desenvolvimento, teste e produção" },
      { code: "A.8.32", title: "Gestão de alterações" },
      { code: "A.8.33", title: "Informação de teste" },
      { code: "A.8.34", title: "Proteção dos sistemas de informação durante testes de auditoria" },
    ]},
  ]

  for (const [domainIndex, domain] of domains27001.entries()) {
    const d = await prisma.frameworkDomain.upsert({
      where: { id: `iso27001-${domain.code}`.replace(/\./g, "_") },
      update: {},
      create: {
        id: `iso27001-${domain.code}`.replace(/\./g, "_"),
        frameworkId: iso27001.id,
        code: domain.code,
        name: domain.name,
        order: domainIndex,
      },
    })
    for (const [ctrlIndex, ctrl] of domain.controls.entries()) {
      await prisma.frameworkControl.upsert({
        where: { id: `iso27001-ctrl-${ctrl.code}`.replace(/\./g, "_") },
        update: {},
        create: {
          id: `iso27001-ctrl-${ctrl.code}`.replace(/\./g, "_"),
          domainId: d.id,
          code: ctrl.code,
          title: ctrl.title,
          order: ctrlIndex,
        },
      })
    }
  }

  // ── NIS2 DOMAINS ─────────────────────────────────────────────────────────────

  const nis2Domains = [
    { code: "ART-21", name: "Medidas de Gestão de Riscos de Cibersegurança", controls: [
      { code: "21.a", title: "Políticas de análise de risco e de segurança dos sistemas de informação" },
      { code: "21.b", title: "Gestão de incidentes" },
      { code: "21.c", title: "Continuidade de atividade e gestão de crises" },
      { code: "21.d", title: "Segurança da cadeia de abastecimento" },
      { code: "21.e", title: "Segurança na aquisição, desenvolvimento e manutenção de redes e sistemas" },
      { code: "21.f", title: "Políticas e procedimentos para avaliar a eficácia das medidas" },
      { code: "21.g", title: "Práticas básicas de higiene informática e formação em cibersegurança" },
      { code: "21.h", title: "Políticas e procedimentos relativos à utilização de criptografia" },
      { code: "21.i", title: "Segurança dos recursos humanos, políticas de controlo de acesso e gestão de ativos" },
      { code: "21.j", title: "Utilização de soluções de autenticação multifator" },
    ]},
    { code: "ART-23", name: "Obrigações de Notificação", controls: [
      { code: "23.1", title: "Notificação precoce (24h)" },
      { code: "23.2", title: "Notificação de incidente (72h)" },
      { code: "23.3", title: "Relatório final (1 mês)" },
    ]},
  ]

  for (const [i, domain] of nis2Domains.entries()) {
    const d = await prisma.frameworkDomain.upsert({
      where: { id: `nis2-${domain.code}` },
      update: {},
      create: {
        id: `nis2-${domain.code}`,
        frameworkId: nis2.id,
        code: domain.code,
        name: domain.name,
        order: i,
      },
    })
    for (const [j, ctrl] of domain.controls.entries()) {
      await prisma.frameworkControl.upsert({
        where: { id: `nis2-ctrl-${ctrl.code}` },
        update: {},
        create: {
          id: `nis2-ctrl-${ctrl.code}`,
          domainId: d.id,
          code: ctrl.code,
          title: ctrl.title,
          order: j,
        },
      })
    }
  }

  // ── SYSTEM THREATS ────────────────────────────────────────────────────────────

  const threatCategoryData = [
    { name: "Ameaças de Rede", threats: [
      "Ataque DDoS", "Man-in-the-Middle", "Sniffing de Rede", "Spoofing", "Scanning de Portas",
    ]},
    { name: "Malware", threats: [
      "Ransomware", "Vírus", "Trojan", "Spyware", "Worm", "Rootkit", "Botnet",
    ]},
    { name: "Engenharia Social", threats: [
      "Phishing", "Spear Phishing", "Vishing", "Smishing", "Pretexting", "Baiting",
    ]},
    { name: "Ameaças Internas", threats: [
      "Funcionário mal-intencionado", "Acesso não autorizado por colaborador", "Fuga de informação interna",
    ]},
    { name: "Ameaças Físicas", threats: [
      "Roubo de equipamento", "Acesso físico não autorizado", "Dano por catástrofe natural",
    ]},
    { name: "Vulnerabilidades de Aplicação", threats: [
      "Injeção SQL", "Cross-Site Scripting (XSS)", "CSRF", "Autenticação fraca", "Exposição de dados sensíveis",
    ]},
  ]

  for (const cat of threatCategoryData) {
    const tc = await prisma.threatCategory.upsert({
      where: { id: `sys-cat-${cat.name.replace(/\s+/g, "_")}` },
      update: {},
      create: {
        id: `sys-cat-${cat.name.replace(/\s+/g, "_")}`,
        name: cat.name,
        isSystem: true,
      },
    })
    for (const threat of cat.threats) {
      await prisma.threat.upsert({
        where: { id: `sys-threat-${threat.replace(/\s+/g, "_").replace(/[()\/,]/g, "")}` },
        update: {},
        create: {
          id: `sys-threat-${threat.replace(/\s+/g, "_").replace(/[()\/,]/g, "")}`,
          categoryId: tc.id,
          name: threat,
          isSystem: true,
        },
      })
    }
  }

  // ── SYSTEM VULNERABILITIES ────────────────────────────────────────────────────

  const systemVulnerabilities = [
    "Software desatualizado", "Patches de segurança em falta", "Configuração incorreta de firewall",
    "Senhas fracas ou padrão", "Ausência de MFA", "Acesso privilegiado excessivo",
    "Falta de encriptação em trânsito", "Falta de encriptação em repouso", "Ausência de backups",
    "Falta de registo de eventos (logs)", "Falta de monitorização de segurança",
    "Ausência de plano de resposta a incidentes", "Formação em cibersegurança insuficiente",
    "Acesso remoto inseguro (sem VPN/MFA)", "Exposição de portas desnecessárias",
    "Dependências de terceiros sem avaliação de risco",
  ]

  for (const name of systemVulnerabilities) {
    await prisma.vulnerability.upsert({
      where: { id: `sys-vuln-${name.replace(/\s+/g, "_").replace(/[()\/,]/g, "")}` },
      update: {},
      create: {
        id: `sys-vuln-${name.replace(/\s+/g, "_").replace(/[()\/,]/g, "")}`,
        name,
        isSystem: true,
      },
    })
  }

  // ── DEFAULT ORGANIZATION & SUPER ADMIN ────────────────────────────────────────

  const org = await prisma.organization.upsert({
    where: { nif: "000000000" },
    update: {},
    create: {
      name: "DataColab — Demo",
      nif: "000000000",
      sector: "Tecnologia de Informação",
      address: "Portugal",
    },
  })

  const password = await bcrypt.hash("Admin@2024!", 12)
  const admin = await prisma.user.upsert({
    where: { email: "admin@grc.local" },
    update: {},
    create: {
      email: "admin@grc.local",
      name: "Administrador GRC",
      password,
    },
  })

  await prisma.userOrganization.upsert({
    where: { userId_organizationId: { userId: admin.id, organizationId: org.id } },
    update: {},
    create: {
      userId: admin.id,
      organizationId: org.id,
      role: "SUPER_ADMIN",
    },
  })

  console.log("✅ Seed completo!")
  console.log(`   Admin: admin@grc.local / Admin@2024!`)
  console.log(`   Org: ${org.name} (${org.id})`)
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
