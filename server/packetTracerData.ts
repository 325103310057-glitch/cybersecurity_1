import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import type {
  PtAssessmentResult,
  PtCurriculumLevel,
  PtSubmissionRecord,
  PtTopologyEdge,
  PtTopologyNode,
  PublicPacketTracerLab,
  PublicPtAssessment,
} from '../shared/packetTracerTypes.ts';

export const CISCO_OFFICIAL_URLS = {
  intro: 'https://www.netacad.com/courses/getting-started-cisco-packet-tracer',
  downloads: 'https://www.netacad.com/resources/lab-downloads',
};

export const PT_CURRICULUM_LEVELS: PtCurriculumLevel[] = [
  {
    id: 'pt-level-1',
    levelNumber: 1,
    title: 'Networking Fundamentals',
    summary: 'Core architecture of local and wide area networks, OSI/TCP-IP layering, addressing, and switching media.',
    topics: [
      'Introduction to computer networks',
      'LAN and WAN',
      'Network topologies',
      'OSI model',
      'TCP/IP model',
      'Networking devices',
      'Ethernet',
      'MAC addressing',
      'IPv4',
      'IPv6',
    ],
    labCodes: ['LAB 001'],
  },
  {
    id: 'pt-level-2',
    levelNumber: 2,
    title: 'Cisco Device Fundamentals',
    summary: 'Navigating the official Cisco Packet Tracer workspace, cabling devices, and building starter topologies.',
    topics: [
      'Packet Tracer interface',
      'Device placement',
      'Network connections',
      'Router fundamentals',
      'Switch fundamentals',
      'End devices',
      'Network topology creation',
      'Basic device configuration',
    ],
    labCodes: ['LAB 001', 'LAB 002'],
  },
  {
    id: 'pt-level-3',
    levelNumber: 3,
    title: 'Router Configuration',
    summary: 'Cisco IOS CLI administration, interface IPv4 activation, secure management passwords, and NVRAM persistence.',
    topics: [
      'Cisco IOS fundamentals',
      'CLI navigation',
      'Hostname configuration',
      'Interface configuration',
      'IP address assignment',
      'Interface activation',
      'Password configuration',
      'Secure management access',
      'Configuration saving',
      'Device troubleshooting',
    ],
    labCodes: ['LAB 003'],
  },
  {
    id: 'pt-level-4',
    levelNumber: 4,
    title: 'Switch Configuration',
    summary: 'Layer 2 segmentation with VLANs, 802.1Q trunk links, router-on-a-stick inter-VLAN routing, and port security.',
    topics: [
      'Switch fundamentals',
      'VLAN creation',
      'VLAN assignment',
      'Access ports',
      'Trunk ports',
      'Inter-VLAN communication',
      'MAC address tables',
      'Port security',
      'Switch troubleshooting',
    ],
    labCodes: ['LAB 004', 'LAB 005', 'LAB 006'],
  },
  {
    id: 'pt-level-5',
    levelNumber: 5,
    title: 'Routing',
    summary: 'Packet forwarding across subnets using static routes, default routes, RIP concepts, and OSPF single-area adjacencies.',
    topics: [
      'Static routing',
      'Default routes',
      'Dynamic routing concepts',
      'RIP',
      'OSPF',
      'Routing tables',
      'Route troubleshooting',
    ],
    labCodes: ['LAB 007', 'LAB 008'],
  },
  {
    id: 'pt-level-6',
    levelNumber: 6,
    title: 'Network Services',
    summary: 'Core enterprise infrastructure services including DHCP pools, DNS resolution, NAT/PAT translation, and ACL filtering.',
    topics: [
      'DHCP',
      'DNS',
      'NAT',
      'PAT',
      'ACLs',
      'Basic network services',
      'Server configuration',
      'Network connectivity',
    ],
    labCodes: ['LAB 009', 'LAB 010', 'LAB 011'],
  },
  {
    id: 'pt-level-7',
    levelNumber: 7,
    title: 'Advanced Networking',
    summary: 'IPv6 dual-stack addressing, VLSM subnet design, redundant campus topologies, wireless integration, and complex diagnostics.',
    topics: [
      'IPv6 configuration',
      'Subnetting',
      'VLSM',
      'Redundant network design',
      'Network security',
      'Wireless networks',
      'Enterprise network topology',
      'Troubleshooting complex networks',
    ],
    labCodes: ['LAB 012', 'LAB 013', 'LAB 015'],
  },
  {
    id: 'pt-level-8',
    levelNumber: 8,
    title: 'Network Security',
    summary: 'Hardening Cisco IOS devices with SSHv2, extended ACLs, port security, VLAN segmentation, and defense-in-depth topology design.',
    topics: [
      'Access control lists',
      'Device hardening',
      'Secure management',
      'SSH',
      'Port security',
      'Network segmentation',
      'Secure topology design',
    ],
    labCodes: ['LAB 010', 'LAB 014', 'LAB 015'],
  },
];

interface ServerPacketTracerLab extends PublicPacketTracerLab {
  iosStarterConfig: string;
  requiredConfigKeywords: string[];
}

function makeSimpleLanTopology(): {
  nodes: PtTopologyNode[];
  edges: PtTopologyEdge[];
  vlanSummary: string[];
} {
  return {
    nodes: [
      { id: 'sw1', label: 'SW1', role: 'switch', model: '2960-24TT', ip: '192.168.10.2', subnet: '/24', vlan: 'VLAN 1', x: 300, y: 110 },
      { id: 'pc1', label: 'PC-A', role: 'pc', model: 'PC-PT', ip: '192.168.10.10', subnet: '/24', gateway: '192.168.10.1', vlan: 'VLAN 1', x: 140, y: 195 },
      { id: 'pc2', label: 'PC-B', role: 'pc', model: 'PC-PT', ip: '192.168.10.11', subnet: '/24', gateway: '192.168.10.1', vlan: 'VLAN 1', x: 300, y: 195 },
      { id: 'srv1', label: 'SRV-01', role: 'server', model: 'Server-PT', ip: '192.168.10.50', subnet: '/24', gateway: '192.168.10.1', vlan: 'VLAN 1', x: 460, y: 195 },
    ],
    edges: [
      { from: 'pc1', to: 'sw1', fromInterface: 'Fa0', toInterface: 'Fa0/1', linkType: 'access', label: 'Copper Straight' },
      { from: 'pc2', to: 'sw1', fromInterface: 'Fa0', toInterface: 'Fa0/2', linkType: 'access', label: 'Copper Straight' },
      { from: 'srv1', to: 'sw1', fromInterface: 'Fa0', toInterface: 'Fa0/24', linkType: 'access', label: 'Copper Straight' },
    ],
    vlanSummary: ['VLAN 1 (Default): 192.168.10.0/24 — PC-A, PC-B, SRV-01'],
  };
}

function makeRouterSwitchTopology(): {
  nodes: PtTopologyNode[];
  edges: PtTopologyEdge[];
  vlanSummary: string[];
} {
  return {
    nodes: [
      { id: 'r1', label: 'R1-HQ', role: 'router', model: '2911 / 1941', ip: '192.168.10.1 / 192.168.20.1', subnet: '/24', x: 300, y: 48 },
      { id: 'sw1', label: 'SW1', role: 'switch', model: '2960-24TT', ip: '192.168.10.2', subnet: '/24', vlan: 'VLAN 10', x: 170, y: 125 },
      { id: 'sw2', label: 'SW2', role: 'switch', model: '2960-24TT', ip: '192.168.20.2', subnet: '/24', vlan: 'VLAN 20', x: 430, y: 125 },
      { id: 'pc1', label: 'PC-OPS', role: 'pc', model: 'PC-PT', ip: '192.168.10.10', subnet: '/24', gateway: '192.168.10.1', vlan: 'VLAN 10', x: 120, y: 200 },
      { id: 'pc2', label: 'PC-ENG', role: 'pc', model: 'PC-PT', ip: '192.168.20.10', subnet: '/24', gateway: '192.168.20.1', vlan: 'VLAN 20', x: 480, y: 200 },
    ],
    edges: [
      { from: 'r1', to: 'sw1', fromInterface: 'G0/0', toInterface: 'G0/1', linkType: 'routed', label: '192.168.10.0/24' },
      { from: 'r1', to: 'sw2', fromInterface: 'G0/1', toInterface: 'G0/1', linkType: 'routed', label: '192.168.20.0/24' },
      { from: 'sw1', to: 'pc1', fromInterface: 'Fa0/1', toInterface: 'Fa0', linkType: 'access', label: 'VLAN 10' },
      { from: 'sw2', to: 'pc2', fromInterface: 'Fa0/1', toInterface: 'Fa0', linkType: 'access', label: 'VLAN 20' },
    ],
    vlanSummary: ['VLAN 10 (OPS): 192.168.10.0/24', 'VLAN 20 (ENG): 192.168.20.0/24'],
  };
}

function makeTrunkInterVlanTopology(): {
  nodes: PtTopologyNode[];
  edges: PtTopologyEdge[];
  vlanSummary: string[];
} {
  return {
    nodes: [
      { id: 'r1', label: 'R1-ROAS', role: 'router', model: '2911', ip: 'G0/0.10 / .20 / .30', subnet: '/24', x: 300, y: 46 },
      { id: 'sw1', label: 'SW-CORE', role: 'switch', model: '2960-24TT', ip: '10.10.99.2', subnet: '/24', vlan: 'VLAN 99 MGMT', x: 300, y: 120 },
      { id: 'pc1', label: 'PC-HR', role: 'pc', model: 'PC-PT', ip: '10.10.10.10', subnet: '/24', gateway: '10.10.10.1', vlan: 'VLAN 10', x: 110, y: 198 },
      { id: 'pc2', label: 'PC-SEC', role: 'pc', model: 'PC-PT', ip: '10.10.20.10', subnet: '/24', gateway: '10.10.20.1', vlan: 'VLAN 20', x: 300, y: 198 },
      { id: 'srv1', label: 'SRV-LAB', role: 'server', model: 'Server-PT', ip: '10.10.30.10', subnet: '/24', gateway: '10.10.30.1', vlan: 'VLAN 30', x: 490, y: 198 },
    ],
    edges: [
      { from: 'r1', to: 'sw1', fromInterface: 'G0/0', toInterface: 'G0/1', linkType: 'trunk', label: '802.1Q Trunk' },
      { from: 'sw1', to: 'pc1', fromInterface: 'Fa0/1', toInterface: 'Fa0', linkType: 'access', label: 'VLAN 10' },
      { from: 'sw1', to: 'pc2', fromInterface: 'Fa0/2', toInterface: 'Fa0', linkType: 'access', label: 'VLAN 20' },
      { from: 'sw1', to: 'srv1', fromInterface: 'Fa0/24', toInterface: 'Fa0', linkType: 'access', label: 'VLAN 30' },
    ],
    vlanSummary: [
      'VLAN 10 (HR): 10.10.10.0/24',
      'VLAN 20 (SEC): 10.10.20.0/24',
      'VLAN 30 (SERVERS): 10.10.30.0/24',
      'VLAN 99 (MGMT): 10.10.99.0/24',
    ],
  };
}

function makeRoutingTopology(protoLabel: string): {
  nodes: PtTopologyNode[];
  edges: PtTopologyEdge[];
  vlanSummary: string[];
} {
  return {
    nodes: [
      { id: 'r1', label: 'R1-HQ', role: 'router', model: '2911', ip: '10.0.12.1', subnet: '/30', x: 170, y: 80 },
      { id: 'r2', label: 'R2-BRANCH', role: 'router', model: '2911', ip: '10.0.12.2 / 10.0.23.1', subnet: '/30', x: 300, y: 80 },
      { id: 'r3', label: 'R3-DC', role: 'router', model: '2911', ip: '10.0.23.2', subnet: '/30', x: 430, y: 80 },
      { id: 'pc1', label: 'LAN-HQ', role: 'pc', model: 'PC-PT', ip: '192.168.1.10', subnet: '/24', gateway: '192.168.1.1', x: 170, y: 185 },
      { id: 'srv1', label: 'DC-SRV', role: 'server', model: 'Server-PT', ip: '192.168.3.50', subnet: '/24', gateway: '192.168.3.1', x: 430, y: 185 },
    ],
    edges: [
      { from: 'r1', to: 'r2', fromInterface: 'G0/0', toInterface: 'G0/0', linkType: 'serial', label: protoLabel },
      { from: 'r2', to: 'r3', fromInterface: 'G0/1', toInterface: 'G0/0', linkType: 'serial', label: protoLabel },
      { from: 'r1', to: 'pc1', fromInterface: 'G0/1', toInterface: 'Fa0', linkType: 'routed', label: '192.168.1.0/24' },
      { from: 'r3', to: 'srv1', fromInterface: 'G0/1', toInterface: 'Fa0', linkType: 'routed', label: '192.168.3.0/24' },
    ],
    vlanSummary: ['Transit R1-R2: 10.0.12.0/30', 'Transit R2-R3: 10.0.23.0/30'],
  };
}

function makeEnterpriseSecurityTopology(): {
  nodes: PtTopologyNode[];
  edges: PtTopologyEdge[];
  vlanSummary: string[];
} {
  return {
    nodes: [
      { id: 'isp', label: 'ISP-CLOUD', role: 'cloud', model: 'Cloud-PT', ip: '203.0.113.1', subnet: '/30', x: 300, y: 38 },
      { id: 'fw1', label: 'R1-EDGE', role: 'firewall', model: '2911 / ASA', ip: '203.0.113.2', subnet: '/30', x: 300, y: 100 },
      { id: 'sw1', label: 'SW-CORE', role: 'switch', model: '3560-24PS', ip: '10.20.99.2', subnet: '/24', vlan: 'VLAN 99', x: 180, y: 165 },
      { id: 'dmz', label: 'DMZ-WEB', role: 'server', model: 'Server-PT', ip: '172.16.10.10', subnet: '/24', vlan: 'DMZ', x: 430, y: 165 },
      { id: 'pc1', label: 'CORP-PC', role: 'pc', model: 'PC-PT', ip: '10.20.10.20', subnet: '/24', vlan: 'VLAN 10', x: 110, y: 218 },
      { id: 'ap1', label: 'AP-WIFI', role: 'wireless_ap', model: 'AP-PT', ip: '10.20.30.5', subnet: '/24', vlan: 'VLAN 30', x: 255, y: 218 },
    ],
    edges: [
      { from: 'isp', to: 'fw1', fromInterface: 'Eth0', toInterface: 'G0/0', linkType: 'routed', label: 'WAN / NAT' },
      { from: 'fw1', to: 'sw1', fromInterface: 'G0/1', toInterface: 'G0/1', linkType: 'trunk', label: '802.1Q + ACL' },
      { from: 'fw1', to: 'dmz', fromInterface: 'G0/2', toInterface: 'Fa0', linkType: 'routed', label: 'DMZ 172.16.10.0/24' },
      { from: 'sw1', to: 'pc1', fromInterface: 'Fa0/1', toInterface: 'Fa0', linkType: 'access', label: 'VLAN 10' },
      { from: 'sw1', to: 'ap1', fromInterface: 'Fa0/10', toInterface: 'Port 0', linkType: 'wireless', label: 'VLAN 30' },
    ],
    vlanSummary: [
      'VLAN 10 (CORP): 10.20.10.0/24',
      'VLAN 30 (WIFI): 10.20.30.0/24',
      'DMZ: 172.16.10.0/24',
      'VLAN 99 (MGMT): 10.20.99.0/24',
    ],
  };
}

const PT_ACTIVITY_NOTICE =
  'Cisco Packet Tracer .pkt files use a proprietary Cisco binary format and cannot be generated outside the official desktop application. Download the DRAQENOR Lab Manual (.md), Cisco IOS Starter Config (.cfg), and Topology Spec (.json), build the topology inside your official Cisco Packet Tracer installation, and upload either your saved .pkt/.pka file or your exported IOS running-config (.txt/.cfg) for review.';

function buildLab(
  base: Omit<ServerPacketTracerLab, 'downloadUrls' | 'activityFileNotice' | 'supportsAutoConfigCheck'>
): ServerPacketTracerLab {
  return {
    ...base,
    activityFileNotice: PT_ACTIVITY_NOTICE,
    supportsAutoConfigCheck: base.requiredConfigKeywords.length > 0,
    downloadUrls: {
      manual: `/api/packet-tracer/labs/${base.id}/download/manual`,
      config: `/api/packet-tracer/labs/${base.id}/download/config`,
      topology: `/api/packet-tracer/labs/${base.id}/download/topology`,
    },
  };
}

const SERVER_PT_LABS: ServerPacketTracerLab[] = [
  buildLab({
    id: 'pt-lab-001',
    code: 'LAB 001',
    levelNumber: 1,
    title: 'Build Your First LAN',
    difficulty: 'Beginner',
    durationMinutes: 30,
    summary: 'Place a Catalyst 2960 switch, two PCs, and a server in Cisco Packet Tracer, cable them with Copper Straight-Through links, assign IPv4 addresses, and verify ICMP reachability.',
    objectives: [
      'Navigate the official Cisco Packet Tracer workspace and device catalog.',
      'Connect end devices to a Layer 2 switch using appropriate Ethernet cabling.',
      'Configure static IPv4 addresses and verify MAC address learning.',
    ],
    equipment: ['1× Cisco 2960-24TT Switch', '2× PC-PT Workstations', '1× Server-PT', 'Copper Straight-Through cables'],
    topology: makeSimpleLanTopology(),
    instructions: [
      'Launch Cisco Packet Tracer after signing in with your eligible Cisco NetAcad account.',
      'Place SW1 (2960-24TT), PC-A, PC-B, and SRV-01 on the workspace.',
      'Cable PC-A to Fa0/1, PC-B to Fa0/2, and SRV-01 to Fa0/24 using Copper Straight-Through cables.',
      'Assign IPv4 addresses from 192.168.10.0/24 and apply the starter hostname configuration on SW1.',
      'Verify ping connectivity and inspect the MAC address table on SW1.',
    ],
    configurationTasks: [
      'Configure hostname SW1 on the Catalyst 2960 switch.',
      'Configure management interface Vlan1 with IP 192.168.10.2 255.255.255.0 and enable it.',
      'Set PC-A (192.168.10.10/24), PC-B (192.168.10.11/24), and SRV-01 (192.168.10.50/24).',
      'Save running-config to startup-config.',
    ],
    expectedOutcome: [
      'All switch port link lights turn green.',
      'PC-A successfully pings PC-B and SRV-01 with 0% packet loss.',
      'show mac address-table lists dynamic entries for Fa0/1, Fa0/2, and Fa0/24.',
    ],
    troubleshooting: [
      'Confirm Copper Straight-Through cables (not Crossover) connect PCs to switch ports.',
      'Ensure subnet masks are 255.255.255.0 on every device.',
      'Run no shutdown on interface Vlan1 if the switch management IP is unreachable.',
    ],
    assessmentCriteria: [
      'Correct topology cabling and port assignments.',
      'Valid non-overlapping IPv4 addressing in 192.168.10.0/24.',
      'Verified ICMP ping reachability and saved configuration.',
    ],
    submissionInstructions: 'Save your topology as LAB001_FirstLAN.pkt or export SW1 running-config as LAB001_SW1.cfg and upload below.',
    iosStarterConfig: `! DRAQENOR LAB 001 — SW1 Starter Configuration\nenable\nconfigure terminal\nhostname SW1\nno ip domain-lookup\ninterface Vlan1\n ip address 192.168.10.2 255.255.255.0\n no shutdown\nexit\nend\ncopy running-config startup-config\n`,
    requiredConfigKeywords: ['hostname sw1', 'interface vlan1', '192.168.10.2'],
  }),
  buildLab({
    id: 'pt-lab-002',
    code: 'LAB 002',
    levelNumber: 2,
    title: 'Configure Two Cisco Switches',
    difficulty: 'Beginner',
    durationMinutes: 40,
    summary: 'Interconnect two Catalyst 2960 switches, configure baseline CLI banners and management SVIs, and verify Layer 2 switching across both segments.',
    objectives: ['Interconnect switches using GigabitEthernet uplinks.', 'Configure MOTD banners and encrypted enable secrets.', 'Inspect CDP neighbors across both switches.'],
    equipment: ['2× Cisco 2960-24TT Switches', '4× PC-PT', 'Copper Straight-Through & Crossover cables'],
    topology: {
      nodes: [
        { id: 'sw1', label: 'SW1-ACC', role: 'switch', model: '2960-24TT', ip: '192.168.10.2', subnet: '/24', x: 190, y: 105 },
        { id: 'sw2', label: 'SW2-ACC', role: 'switch', model: '2960-24TT', ip: '192.168.10.3', subnet: '/24', x: 410, y: 105 },
        { id: 'pc1', label: 'PC1', role: 'pc', model: 'PC-PT', ip: '192.168.10.10', subnet: '/24', x: 125, y: 198 },
        { id: 'pc2', label: 'PC2', role: 'pc', model: 'PC-PT', ip: '192.168.10.11', subnet: '/24', x: 255, y: 198 },
        { id: 'pc3', label: 'PC3', role: 'pc', model: 'PC-PT', ip: '192.168.10.20', subnet: '/24', x: 345, y: 198 },
        { id: 'pc4', label: 'PC4', role: 'pc', model: 'PC-PT', ip: '192.168.10.21', subnet: '/24', x: 475, y: 198 },
      ],
      edges: [
        { from: 'sw1', to: 'sw2', fromInterface: 'G0/1', toInterface: 'G0/1', linkType: 'trunk', label: 'Crossover Uplink' },
        { from: 'sw1', to: 'pc1', fromInterface: 'Fa0/1', toInterface: 'Fa0', linkType: 'access' },
        { from: 'sw1', to: 'pc2', fromInterface: 'Fa0/2', toInterface: 'Fa0', linkType: 'access' },
        { from: 'sw2', to: 'pc3', fromInterface: 'Fa0/1', toInterface: 'Fa0', linkType: 'access' },
        { from: 'sw2', to: 'pc4', fromInterface: 'Fa0/2', toInterface: 'Fa0', linkType: 'access' },
      ],
      vlanSummary: ['Flat VLAN 1 Management & Access: 192.168.10.0/24'],
    },
    instructions: [
      'Connect SW1 G0/1 to SW2 G0/1 using a Copper Crossover cable.',
      'Connect two PCs to each switch.',
      'Configure unique hostnames, enable secret, service password-encryption, and MOTD banner on both switches.',
      'Verify neighbors using show cdp neighbors and end-to-end pings.',
    ],
    configurationTasks: ['Set hostnames SW1-ACC and SW2-ACC.', 'Configure enable secret and service password-encryption.', 'Configure Vlan1 management IPs .2 and .3.'],
    expectedOutcome: ['CDP detects the peer switch on G0/1.', 'PC1 reaches PC4 across the switch uplink.'],
    troubleshooting: ['Wait 30 seconds for Spanning Tree listening/learning convergence if initial pings fail.', 'Verify both switches share the 192.168.10.0/24 subnet.'],
    assessmentCriteria: ['Working inter-switch uplink.', 'Passwords encrypted in running-config.', 'Verified cross-switch connectivity.'],
    submissionInstructions: 'Upload LAB002_TwoSwitches.pkt or exported switch running-config (.cfg/.txt).',
    iosStarterConfig: `enable\nconfigure terminal\nhostname SW1-ACC\nservice password-encryption\nenable secret ClassLab123!\nbanner motd #Authorized DRAQENOR Lab Access Only#\ninterface Vlan1\n ip address 192.168.10.2 255.255.255.0\n no shutdown\nend\ncopy running-config startup-config\n`,
    requiredConfigKeywords: ['hostname sw1', 'enable secret', 'service password-encryption', 'banner motd'],
  }),
  buildLab({
    id: 'pt-lab-003',
    code: 'LAB 003',
    levelNumber: 3,
    title: 'Configure a Router',
    difficulty: 'Beginner',
    durationMinutes: 45,
    summary: 'Configure a Cisco 2911/1941 router to connect two separate IPv4 subnets with proper interface descriptions, activation, CLI security, and saved NVRAM configuration.',
    objectives: ['Assign IPv4 gateway addresses to GigabitEthernet interfaces.', 'Activate interfaces with no shutdown.', 'Secure console and VTY lines and save configs.'],
    equipment: ['1× Cisco 2911 Router', '2× Cisco 2960 Switches', '2× PC-PT'],
    topology: makeRouterSwitchTopology(),
    instructions: [
      'Build the two-LAN router topology matching the DRAQENOR diagram.',
      'Configure R1-HQ interfaces G0/0 (192.168.10.1/24) and G0/1 (192.168.20.1/24).',
      'Enable both interfaces with no shutdown and add clear interface descriptions.',
      'Configure default gateways on PC-OPS and PC-ENG and verify routed pings.',
    ],
    configurationTasks: ['Set hostname R1-HQ.', 'Configure G0/0 and G0/1 IPv4 addresses and descriptions.', 'Enable login passwords and save startup-config.'],
    expectedOutcome: ['show ip interface brief shows G0/0 and G0/1 as up/up.', 'PC-OPS pings PC-ENG through R1-HQ.'],
    troubleshooting: ['Missing default gateway on PCs is the #1 cause of failed inter-subnet pings.', 'Confirm no shutdown was executed on every active router interface.'],
    assessmentCriteria: ['Correct gateway addressing.', 'Both interfaces up/up with descriptions.', 'Successful cross-subnet ICMP test.'],
    submissionInstructions: 'Upload LAB003_Router.pkt or exported R1-HQ running-config (.cfg/.txt).',
    iosStarterConfig: `enable\nconfigure terminal\nhostname R1-HQ\ninterface GigabitEthernet0/0\n description OPS-LAN-GW\n ip address 192.168.10.1 255.255.255.0\n no shutdown\ninterface GigabitEthernet0/1\n description ENG-LAN-GW\n ip address 192.168.20.1 255.255.255.0\n no shutdown\nend\ncopy running-config startup-config\n`,
    requiredConfigKeywords: ['hostname r1-hq', '192.168.10.1', '192.168.20.1', 'no shutdown'],
  }),
  buildLab({
    id: 'pt-lab-004',
    code: 'LAB 004',
    levelNumber: 4,
    title: 'Create VLANs',
    difficulty: 'Intermediate',
    durationMinutes: 45,
    summary: 'Segment switch ports into named VLANs (10 HR, 20 SEC, 30 SERVERS, 99 MGMT) and assign access interfaces securely.',
    objectives: ['Create and name VLANs on Catalyst switches.', 'Assign access ports to designated VLANs.', 'Confirm Layer 2 broadcast domain isolation.'],
    equipment: ['1× Cisco 2960-24TT Switch', '3× PC-PT / Server-PT'],
    topology: makeTrunkInterVlanTopology(),
    instructions: [
      'Create VLAN 10 (HR), VLAN 20 (SEC), VLAN 30 (SERVERS), and VLAN 99 (MGMT).',
      'Assign Fa0/1 to VLAN 10, Fa0/2 to VLAN 20, and Fa0/24 to VLAN 30 as static access ports.',
      'Run show vlan brief and confirm hosts in different VLANs cannot reach each other without routing.',
    ],
    configurationTasks: ['Define VLANs 10, 20, 30, and 99 with names.', 'Set switchport mode access and switchport access vlan.', 'Verify VLAN isolation.'],
    expectedOutcome: ['show vlan brief accurately reflects every port assignment.', 'Direct pings between VLAN 10 and VLAN 20 fail as expected prior to routing.'],
    troubleshooting: ['Verify port numbers match Fa0/1, Fa0/2, and Fa0/24.', 'Ensure switchport mode access is applied before assigning VLAN.'],
    assessmentCriteria: ['All four VLANs named correctly.', 'Access ports assigned without stray ports.'],
    submissionInstructions: 'Upload LAB004_VLANs.pkt or SW-CORE running-config (.cfg/.txt).',
    iosStarterConfig: `enable\nconfigure terminal\nvlan 10\n name HR\nvlan 20\n name SEC\nvlan 30\n name SERVERS\nvlan 99\n name MGMT\ninterface FastEthernet0/1\n switchport mode access\n switchport access vlan 10\ninterface FastEthernet0/2\n switchport mode access\n switchport access vlan 20\ninterface FastEthernet0/24\n switchport mode access\n switchport access vlan 30\nend\n`,
    requiredConfigKeywords: ['vlan 10', 'vlan 20', 'vlan 30', 'switchport access vlan'],
  }),
  buildLab({
    id: 'pt-lab-005',
    code: 'LAB 005',
    levelNumber: 4,
    title: 'Configure Trunk Ports',
    difficulty: 'Intermediate',
    durationMinutes: 45,
    summary: 'Configure IEEE 802.1Q trunk links with an explicit native VLAN and allowed VLAN list between switches and upstream routers.',
    objectives: ['Enable static 802.1Q trunking on uplink ports.', 'Set native VLAN 99 to harden against VLAN hopping.', 'Restrict allowed VLANs explicitly.'],
    equipment: ['2× Cisco 2960-24TT Switches', '1× Cisco 2911 Router'],
    topology: makeTrunkInterVlanTopology(),
    instructions: [
      'Configure GigabitEthernet0/1 as a static trunk using switchport mode trunk.',
      'Set native VLAN 99 with switchport trunk native vlan 99.',
      'Restrict permitted VLANs to 10,20,30,99 and verify with show interfaces trunk.',
    ],
    configurationTasks: ['Set trunk mode on G0/1.', 'Configure native VLAN 99.', 'Configure switchport trunk allowed vlan 10,20,30,99.'],
    expectedOutcome: ['show interfaces trunk lists G0/1 as 802.1Q trunking with native VLAN 99.'],
    troubleshooting: ['Native VLAN mismatch alerts indicate one side of the trunk still uses VLAN 1.'],
    assessmentCriteria: ['Trunk active with native VLAN 99 and explicit allowlist.'],
    submissionInstructions: 'Upload LAB005_Trunks.pkt or exported switch running-config (.cfg/.txt).',
    iosStarterConfig: `enable\nconfigure terminal\ninterface GigabitEthernet0/1\n switchport mode trunk\n switchport trunk native vlan 99\n switchport trunk allowed vlan 10,20,30,99\nend\n`,
    requiredConfigKeywords: ['switchport mode trunk', 'native vlan 99', 'allowed vlan'],
  }),
  buildLab({
    id: 'pt-lab-006',
    code: 'LAB 006',
    levelNumber: 4,
    title: 'Implement Inter-VLAN Routing',
    difficulty: 'Intermediate',
    durationMinutes: 55,
    summary: 'Configure Router-on-a-Stick (ROAS) subinterfaces with dot1Q encapsulation to route traffic between VLAN 10, VLAN 20, and VLAN 30.',
    objectives: ['Create 802.1Q router subinterfaces.', 'Align IPv4 default gateways with VLAN subnets.', 'Verify inter-VLAN reachability end-to-end.'],
    equipment: ['1× Cisco 2911 Router', '1× Cisco 2960-24TT Switch', '3× End Devices'],
    topology: makeTrunkInterVlanTopology(),
    instructions: [
      'Ensure SW-CORE G0/1 is configured as an 802.1Q trunk toward R1-ROAS G0/0.',
      'Create subinterfaces G0/0.10, G0/0.20, and G0/0.30 on R1-ROAS.',
      'Enable physical parent interface G0/0 with no shutdown.',
      'Test pings between PC-HR, PC-SEC, and SRV-LAB.',
    ],
    configurationTasks: ['Configure encapsulation dot1Q 10, 20, and 30.', 'Assign gateway IPs 10.10.x.1/24.', 'Activate G0/0 parent interface.'],
    expectedOutcome: ['PC-HR pings SRV-LAB across VLAN boundaries via R1-ROAS.'],
    troubleshooting: ['Always execute no shutdown on the physical parent interface G0/0.'],
    assessmentCriteria: ['Subinterface tags match switch VLAN IDs.', 'Full inter-VLAN ICMP connectivity.'],
    submissionInstructions: 'Upload LAB006_InterVLAN.pkt or R1-ROAS running-config (.cfg/.txt).',
    iosStarterConfig: `enable\nconfigure terminal\nhostname R1-ROAS\ninterface GigabitEthernet0/0\n no shutdown\ninterface GigabitEthernet0/0.10\n encapsulation dot1Q 10\n ip address 10.10.10.1 255.255.255.0\ninterface GigabitEthernet0/0.20\n encapsulation dot1Q 20\n ip address 10.10.20.1 255.255.255.0\ninterface GigabitEthernet0/0.30\n encapsulation dot1Q 30\n ip address 10.10.30.1 255.255.255.0\nend\n`,
    requiredConfigKeywords: ['encapsulation dot1q 10', 'encapsulation dot1q 20', 'encapsulation dot1q 30'],
  }),
  buildLab({
    id: 'pt-lab-007',
    code: 'LAB 007',
    levelNumber: 5,
    title: 'Configure Static Routing',
    difficulty: 'Intermediate',
    durationMinutes: 50,
    summary: 'Interconnect HQ, Branch, and Data Center routers using deterministic static routes and default routes verified in the routing table.',
    objectives: ['Add static ip route entries across multi-hop links.', 'Configure default gateway-of-last-resort routes.', 'Trace end-to-end forwarding paths.'],
    equipment: ['3× Cisco 2911 Routers', '1× PC-PT', '1× Server-PT'],
    topology: makeRoutingTopology('Static /30'),
    instructions: [
      'Configure transit links 10.0.12.0/30 and 10.0.23.0/30.',
      'Add return and forward static routes so every router knows 192.168.1.0/24 and 192.168.3.0/24.',
      'Configure default route 0.0.0.0 0.0.0.0 toward the core hop on edge routers.',
      'Verify with show ip route and tracert.',
    ],
    configurationTasks: ['Configure ip route entries on R1, R2, and R3.', 'Include a default route on R1-HQ.', 'Verify symmetric reachability.'],
    expectedOutcome: ['Routing tables list S and S* entries.', 'LAN-HQ traces through R1 -> R2 -> R3 to reach DC-SRV.'],
    troubleshooting: ['Check return routing on R3; one-way static routes cause silent ping timeouts.'],
    assessmentCriteria: ['Symmetric routes present across all three routers.', 'Successful traceroute.'],
    submissionInstructions: 'Upload LAB007_StaticRouting.pkt or exported router running-config (.cfg/.txt).',
    iosStarterConfig: `enable\nconfigure terminal\nhostname R1-HQ\nip route 192.168.3.0 255.255.255.0 10.0.12.2\nip route 0.0.0.0 0.0.0.0 10.0.12.2\nend\n`,
    requiredConfigKeywords: ['ip route', '10.0.12.2'],
  }),
  buildLab({
    id: 'pt-lab-008',
    code: 'LAB 008',
    levelNumber: 5,
    title: 'Configure OSPF',
    difficulty: 'Intermediate',
    durationMinutes: 60,
    summary: 'Deploy single-area OSPFv2 (Area 0) across three routers, designate passive LAN interfaces, and verify FULL neighbor adjacencies.',
    objectives: ['Configure OSPFv2 process and wildcard masks.', 'Secure LAN segments with passive-interface.', 'Verify neighbor states and learned OSPF routes.'],
    equipment: ['3× Cisco 2911 Routers', '1× PC-PT', '1× Server-PT'],
    topology: makeRoutingTopology('OSPF Area 0'),
    instructions: [
      'Enable router ospf 1 on R1, R2, and R3 with explicit router-ids.',
      'Advertise transit and LAN networks into area 0 using inverse wildcard masks.',
      'Set passive-interface on user-facing GigabitEthernet ports.',
      'Validate adjacencies using show ip ospf neighbor.',
    ],
    configurationTasks: ['Enable router ospf 1.', 'Assign router-id.', 'Advertise networks in area 0.', 'Mark LAN interfaces passive.'],
    expectedOutcome: ['show ip ospf neighbor displays FULL state.', 'show ip route ospf lists O routes across all routers.'],
    troubleshooting: ['Ensure matching area IDs and subnet masks on directly connected interfaces.'],
    assessmentCriteria: ['All neighbors reach FULL state.', 'End-to-end ping succeeds without static routes.'],
    submissionInstructions: 'Upload LAB008_OSPF.pkt or router running-config (.cfg/.txt).',
    iosStarterConfig: `enable\nconfigure terminal\nrouter ospf 1\n router-id 1.1.1.1\n network 10.0.12.0 0.0.0.3 area 0\n network 192.168.1.0 0.0.0.255 area 0\n passive-interface GigabitEthernet0/1\nend\n`,
    requiredConfigKeywords: ['router ospf', 'area 0', 'passive-interface'],
  }),
  buildLab({
    id: 'pt-lab-009',
    code: 'LAB 009',
    levelNumber: 6,
    title: 'Configure DHCP',
    difficulty: 'Intermediate',
    durationMinutes: 45,
    summary: 'Deploy a Cisco IOS DHCP server pool with excluded static ranges, default gateway, DNS server options, and verify automatic client lease assignment.',
    objectives: ['Exclude static infrastructure addresses.', 'Create and tune a DHCPv4 address pool.', 'Verify DHCP leases on client PCs.'],
    equipment: ['1× Cisco 2911 Router', '1× Cisco 2960 Switch', '2× PC-PT'],
    topology: makeRouterSwitchTopology(),
    instructions: [
      'Exclude 192.168.10.1 through 192.168.10.9 from DHCP leasing.',
      'Create pool OPS_POOL for 192.168.10.0/24 with default-router and dns-server.',
      'Switch PC-OPS to DHCP mode and inspect the leased IP address.',
    ],
    configurationTasks: ['Configure ip dhcp excluded-address.', 'Configure ip dhcp pool.', 'Set network, default-router, and dns-server.'],
    expectedOutcome: ['PC-OPS automatically receives 192.168.10.10 or higher.', 'show ip dhcp binding lists the active lease.'],
    troubleshooting: ['Verify the DHCP pool subnet matches the router interface IP on that segment.'],
    assessmentCriteria: ['Static gateway excluded from pool.', 'Active client binding confirmed.'],
    submissionInstructions: 'Upload LAB009_DHCP.pkt or R1 running-config (.cfg/.txt).',
    iosStarterConfig: `enable\nconfigure terminal\nip dhcp excluded-address 192.168.10.1 192.168.10.9\nip dhcp pool OPS_POOL\n network 192.168.10.0 255.255.255.0\n default-router 192.168.10.1\n dns-server 8.8.8.8\nend\n`,
    requiredConfigKeywords: ['ip dhcp excluded-address', 'ip dhcp pool', 'default-router'],
  }),
  buildLab({
    id: 'pt-lab-010',
    code: 'LAB 010',
    levelNumber: 6,
    title: 'Implement ACLs',
    difficulty: 'Intermediate',
    durationMinutes: 55,
    summary: 'Author and apply extended named IPv4 Access Control Lists (ACLs) enforcing least-privilege traffic filtering between user VLANs and servers.',
    objectives: ['Differentiate standard vs extended ACL placement.', 'Block unauthorized protocols while allowing HTTP/HTTPS.', 'Verify ACL hit counts.'],
    equipment: ['1× Cisco 2911 Router', '1× Switch', '2× PCs', '1× Server-PT'],
    topology: makeEnterpriseSecurityTopology(),
    instructions: [
      'Create extended named ACL PROTECT_DMZ.',
      'Permit TCP 80 and 443 from CORP (10.20.10.0/24) to DMZ-WEB (172.16.10.10).',
      'Deny ICMP/Telnet explicitly and apply permit ip any any or least-privilege return rule.',
      'Apply inbound on the source interface and confirm hit counters via show access-lists.',
    ],
    configurationTasks: ['Create ip access-list extended.', 'Apply access-group on interface.', 'Test allowed vs blocked ports.'],
    expectedOutcome: ['HTTP reaches DMZ-WEB while Telnet/unauthorized traffic is blocked and logged.'],
    troubleshooting: ['Remember the implicit deny ip any any at the end of every Cisco ACL.'],
    assessmentCriteria: ['Extended ACL applied on closest source interface.', 'Verified hit counters.'],
    submissionInstructions: 'Upload LAB010_ACLs.pkt or router running-config (.cfg/.txt).',
    iosStarterConfig: `enable\nconfigure terminal\nip access-list extended PROTECT_DMZ\n permit tcp 10.20.10.0 0.0.0.255 host 172.16.10.10 eq 443\n permit tcp 10.20.10.0 0.0.0.255 host 172.16.10.10 eq 80\n deny tcp any host 172.16.10.10 eq 23\n permit ip any any\ninterface GigabitEthernet0/1\n ip access-group PROTECT_DMZ in\nend\n`,
    requiredConfigKeywords: ['ip access-list extended', 'ip access-group'],
  }),
  buildLab({
    id: 'pt-lab-011',
    code: 'LAB 011',
    levelNumber: 6,
    title: 'Configure NAT and PAT',
    difficulty: 'Intermediate',
    durationMinutes: 55,
    summary: 'Translate private RFC 1918 corporate addresses to a public WAN interface using PAT (NAT Overload) and verify translation tables.',
    objectives: ['Mark inside and outside NAT interfaces.', 'Create an ACL identifying translatable inside traffic.', 'Verify active translations with show ip nat translations.'],
    equipment: ['1× Edge Router', '1× ISP Cloud/Router', '1× Internal PC', '1× Public Server'],
    topology: makeEnterpriseSecurityTopology(),
    instructions: [
      'Mark G0/1 as ip nat inside and G0/0 as ip nat outside.',
      'Configure standard ACL 10 matching 10.20.10.0/24.',
      'Bind PAT overload using ip nat inside source list 10 interface GigabitEthernet0/0 overload.',
      'Send traffic to the external server and inspect NAT translations.',
    ],
    configurationTasks: ['Set ip nat inside/outside.', 'Define ACL 10.', 'Apply NAT overload rule.'],
    expectedOutcome: ['show ip nat translations maps internal private IPs to the public WAN interface IP with unique ports.'],
    troubleshooting: ['If translations stay empty, verify both ip nat inside and ip nat outside are configured.'],
    assessmentCriteria: ['Working PAT overload translation verified.'],
    submissionInstructions: 'Upload LAB011_NAT_PAT.pkt or edge router running-config (.cfg/.txt).',
    iosStarterConfig: `enable\nconfigure terminal\naccess-list 10 permit 10.20.10.0 0.0.0.255\ninterface GigabitEthernet0/1\n ip nat inside\ninterface GigabitEthernet0/0\n ip nat outside\nexit\nip nat inside source list 10 interface GigabitEthernet0/0 overload\nend\n`,
    requiredConfigKeywords: ['ip nat inside', 'ip nat outside', 'overload'],
  }),
  buildLab({
    id: 'pt-lab-012',
    code: 'LAB 012',
    levelNumber: 7,
    title: 'Build an Enterprise Network',
    difficulty: 'Advanced',
    durationMinutes: 90,
    summary: 'Integrate core switching, VLANs, trunking, DHCP, wireless access, DMZ isolation, NAT/PAT, and OSPF into a multi-tier campus enterprise architecture.',
    objectives: ['Apply VLSM subnetting across departments.', 'Integrate wired, wireless, and DMZ zones.', 'Combine routing, DHCP, and NAT cleanly.'],
    equipment: ['Edge Router', 'Layer 3 Core Switch 3560', 'Wireless AP', 'DMZ Server', 'Corporate Workstations'],
    topology: makeEnterpriseSecurityTopology(),
    instructions: [
      'Plan IPv4/VLSM subnets for CORP, WIFI, DMZ, and MGMT.',
      'Deploy trunks, SVIs, DHCP pools, and NAT overload.',
      'Connect the wireless access point to VLAN 30 with WPA2 security.',
      'Document complete end-to-end verification tests.',
    ],
    configurationTasks: ['Configure multi-VLAN routing.', 'Configure DHCP and NAT.', 'Secure wireless SSID with WPA2-PSK.'],
    expectedOutcome: ['Wired and wireless clients access internal and external resources while respecting DMZ boundaries.'],
    troubleshooting: ['Use Packet Tracer Simulation Mode to inspect PDU drops hop by hop.'],
    assessmentCriteria: ['All campus zones operational.', 'Zero IP overlaps or routing loops.'],
    submissionInstructions: 'Upload LAB012_Enterprise.pkt or combined core/edge config (.cfg/.txt).',
    iosStarterConfig: `enable\nconfigure terminal\nhostname SW-CORE\nip routing\nvlan 10\n name CORP\nvlan 30\n name WIFI\nvlan 99\n name MGMT\nend\n`,
    requiredConfigKeywords: ['ip routing', 'vlan 10', 'vlan 30'],
  }),
  buildLab({
    id: 'pt-lab-013',
    code: 'LAB 013',
    levelNumber: 7,
    title: 'Troubleshoot Network Connectivity',
    difficulty: 'Advanced',
    durationMinutes: 60,
    summary: 'Follow a structured OSI bottom-up troubleshooting methodology to diagnose physical mismatches, VLAN drift, wrong gateways, blocked ACLs, and missing return routes.',
    objectives: ['Apply Layer 1 → Layer 7 diagnostic workflow.', 'Interpret show commands systematically.', 'Document root causes and permanent fixes.'],
    equipment: ['Multi-router campus topology in Packet Tracer'],
    topology: makeRoutingTopology('Debug Lab'),
    instructions: [
      'Verify link lights and interface states with show ip interface brief.',
      'Validate VLAN assignments and trunk status with show vlan brief and show interfaces trunk.',
      'Inspect routing tables with show ip route and trace packets with tracert.',
      'Audit ACL rules and NAT translation tables for silent drops.',
    ],
    configurationTasks: ['Capture pre-fix show output.', 'Correct misconfigured interfaces/routes.', 'Verify 100% reachability.'],
    expectedOutcome: ['Structured incident note listing every fault discovered and fixed.'],
    troubleshooting: ['Isolate one layer at a time before changing configs.'],
    assessmentCriteria: ['Complete root-cause log.', 'Restored connectivity verified via ping and traceroute.'],
    submissionInstructions: 'Upload LAB013_Troubleshoot.pkt or diagnostic report + fixed running-config (.txt/.cfg).',
    iosStarterConfig: `! Diagnostic commands checklist\nshow ip interface brief\nshow vlan brief\nshow interfaces trunk\nshow ip route\nshow access-lists\nshow ip nat translations\n`,
    requiredConfigKeywords: ['show ip interface brief', 'show ip route'],
  }),
  buildLab({
    id: 'pt-lab-014',
    code: 'LAB 014',
    levelNumber: 8,
    title: 'Design a Secure Network',
    difficulty: 'Advanced',
    durationMinutes: 75,
    summary: 'Harden Cisco IOS routers and switches using SSHv2, RSA 2048-bit keys, local authentication, switch port security, unused port shutdown, and management ACLs.',
    objectives: ['Disable insecure Telnet and enable SSHv2.', 'Enforce switchport port-security with MAC limits.', 'Shut down unused switch ports inside a parking VLAN.'],
    equipment: ['1× Router 2911', '1× Switch 2960-24TT', 'Workstations'],
    topology: makeEnterpriseSecurityTopology(),
    instructions: [
      'Set ip domain-name draqenor.lab and generate 2048-bit RSA keys.',
      'Enable ip ssh version 2 and set transport input ssh on line vty 0 4.',
      'Enable port-security with maximum 1 and violation restrict on access ports.',
      'Disable unused switch ports with shutdown.',
    ],
    configurationTasks: ['Configure SSHv2 and disable Telnet.', 'Apply port-security on access ports.', 'Create local admin account with secret.'],
    expectedOutcome: ['SSH login succeeds while Telnet is refused.', 'show port-security displays active sticky protection.'],
    troubleshooting: ['Generate RSA keys only after setting both hostname and ip domain-name.'],
    assessmentCriteria: ['SSHv2 enforced exclusively.', 'Port security active on all user ports.'],
    submissionInstructions: 'Upload LAB014_SecureNetwork.pkt or hardened running-config (.cfg/.txt).',
    iosStarterConfig: `enable\nconfigure terminal\nhostname R1-SEC\nip domain-name draqenor.lab\nusername netadmin secret StrongLabPass2026!\ncrypto key generate rsa modulus 2048\nip ssh version 2\nline vty 0 4\n login local\n transport input ssh\nexit\ninterface FastEthernet0/1\n switchport mode access\n switchport port-security\n switchport port-security maximum 1\n switchport port-security mac-address sticky\nend\n`,
    requiredConfigKeywords: ['ip ssh version 2', 'transport input ssh', 'port-security'],
  }),
  buildLab({
    id: 'pt-lab-015',
    code: 'LAB 015',
    levelNumber: 8,
    title: 'Complete an Advanced Networking Project',
    difficulty: 'Advanced',
    durationMinutes: 120,
    summary: 'Capstone project combining dual-stack IPv4/IPv6 addressing, redundant core design, OSPF routing, VLAN segmentation, DHCP, NAT/PAT, DMZ ACLs, and SSHv2 hardening.',
    objectives: ['Architect an end-to-end secure enterprise topology.', 'Deliver dual-stack IPv4/IPv6 connectivity.', 'Produce verifiable security and routing documentation.'],
    equipment: ['Full enterprise Packet Tracer topology (routers, L3/L2 switches, DMZ servers, PCs, AP)'],
    topology: makeEnterpriseSecurityTopology(),
    instructions: [
      'Design a complete addressing plan covering IPv4 VLSM and IPv6 /64 subnets.',
      'Implement redundant switch links, VLANs 10/20/30/99, and OSPF Area 0.',
      'Enforce extended ACLs, SSHv2 management, NAT/PAT, and port security.',
      'Submit your final .pkt file and exported running configurations for instructor evaluation.',
    ],
    configurationTasks: ['Enable ipv6 unicast-routing.', 'Configure OSPF, VLANs, DHCP, NAT, ACLs, and SSHv2.', 'Document test matrix.'],
    expectedOutcome: ['Capstone topology satisfies every connectivity and security requirement.'],
    troubleshooting: ['Verify IPv4 and IPv6 routing tables independently before auditing ACL filters.'],
    assessmentCriteria: ['Full enterprise feature matrix implemented and verified.'],
    submissionInstructions: 'Upload LAB015_Capstone.pkt and exported configs (.cfg/.txt) for instructor grading.',
    iosStarterConfig: `enable\nconfigure terminal\nhostname R1-CAPSTONE\nipv6 unicast-routing\nrouter ospf 1\n router-id 10.10.10.1\nip ssh version 2\nline vty 0 4\n login local\n transport input ssh\nend\n`,
    requiredConfigKeywords: ['ipv6 unicast-routing', 'router ospf', 'ip ssh version 2'],
  }),
];

interface ServerPtAssessmentQuestion {
  id: string;
  topic: string;
  prompt: string;
  options: { id: string; label: string }[];
  marks: number;
  correctOptionId: string;
  explanation: string;
}

interface ServerPtAssessment extends Omit<PublicPtAssessment, 'questions'> {
  questions: ServerPtAssessmentQuestion[];
}

const SERVER_PT_ASSESSMENTS: ServerPtAssessment[] = [
  {
    id: 'pt-exam-fundamentals',
    title: 'Cisco Networking & Packet Tracer — Core Practical Assessment',
    description: 'Timed assessment covering IPv4/subnetting, VLANs, trunking, router gateways, static routing, OSPF, DHCP, ACLs, and NAT.',
    durationMinutes: 25,
    passPercentage: 70,
    totalMarks: 50,
    questions: [
      {
        id: 'q1',
        topic: 'Subnetting',
        prompt: 'How many usable host IPv4 addresses are available in a /26 subnet?',
        options: [
          { id: 'a', label: '30 usable hosts' },
          { id: 'b', label: '62 usable hosts' },
          { id: 'c', label: '64 usable hosts' },
          { id: 'd', label: '126 usable hosts' },
        ],
        marks: 5,
        correctOptionId: 'b',
        explanation: 'A /26 leaves 6 host bits (2^6 - 2 = 62 usable addresses).',
      },
      {
        id: 'q2',
        topic: 'VLANs',
        prompt: 'Which Cisco IOS command assigns FastEthernet0/5 to VLAN 20 as an access port?',
        options: [
          { id: 'a', label: 'switchport trunk allowed vlan 20' },
          { id: 'b', label: 'switchport access vlan 20' },
          { id: 'c', label: 'ip vlan 20 access' },
          { id: 'd', label: 'vlan database 20' },
        ],
        marks: 5,
        correctOptionId: 'b',
        explanation: 'Access ports belong to a single VLAN using switchport access vlan <id>.',
      },
      {
        id: 'q3',
        topic: 'Trunking',
        prompt: 'Which standard protocol tags frames across Ethernet trunks between switches and routers?',
        options: [
          { id: 'a', label: 'IEEE 802.1X' },
          { id: 'b', label: 'IEEE 802.1Q' },
          { id: 'c', label: 'IEEE 802.3af' },
          { id: 'd', label: 'OSPFv2' },
        ],
        marks: 5,
        correctOptionId: 'b',
        explanation: 'IEEE 802.1Q inserts a 4-byte VLAN tag into Ethernet frames.',
      },
      {
        id: 'q4',
        topic: 'Router Configuration',
        prompt: 'Why does a newly configured Cisco Router-on-a-Stick subinterface stay down if you forget a step?',
        options: [
          { id: 'a', label: 'Subinterfaces require RIP enabled first' },
          { id: 'b', label: 'The physical parent interface is shutdown by default' },
          { id: 'c', label: 'DHCP must lease an address to G0/0' },
          { id: 'd', label: 'SSHv2 is required before routing starts' },
        ],
        marks: 5,
        correctOptionId: 'b',
        explanation: 'Subinterfaces remain down until the physical parent interface receives no shutdown.',
      },
      {
        id: 'q5',
        topic: 'Static Routing',
        prompt: 'Which static route acts as the IPv4 default gateway of last resort?',
        options: [
          { id: 'a', label: 'ip route 255.255.255.255 0.0.0.0 <next-hop>' },
          { id: 'b', label: 'ip route 0.0.0.0 0.0.0.0 <next-hop>' },
          { id: 'c', label: 'ip route 192.168.0.0 255.255.0.0 <next-hop>' },
          { id: 'd', label: 'default-gateway ospf <next-hop>' },
        ],
        marks: 5,
        correctOptionId: 'b',
        explanation: '0.0.0.0 0.0.0.0 matches every destination when no more specific route exists.',
      },
      {
        id: 'q6',
        topic: 'OSPF',
        prompt: 'Which wildcard mask matches a /30 point-to-point transit network in OSPFv2?',
        options: [
          { id: 'a', label: '0.0.0.255' },
          { id: 'b', label: '0.0.0.15' },
          { id: 'c', label: '0.0.0.3' },
          { id: 'd', label: '0.0.0.0' },
        ],
        marks: 5,
        correctOptionId: 'c',
        explanation: '255.255.255.255 - 255.255.255.252 = 0.0.0.3.',
      },
      {
        id: 'q7',
        topic: 'DHCP',
        prompt: 'Which command prevents a Cisco IOS DHCP pool from leasing static server addresses?',
        options: [
          { id: 'a', label: 'ip dhcp deny-pool' },
          { id: 'b', label: 'ip dhcp excluded-address' },
          { id: 'c', label: 'ip dhcp reserve' },
          { id: 'd', label: 'no dhcp lease' },
        ],
        marks: 5,
        correctOptionId: 'b',
        explanation: 'ip dhcp excluded-address reserves ranges for gateways, switches, and servers.',
      },
      {
        id: 'q8',
        topic: 'ACLs',
        prompt: 'Where should an extended IPv4 ACL ideally be placed per Cisco best practice?',
        options: [
          { id: 'a', label: 'As close to the source of the traffic as possible' },
          { id: 'b', label: 'Always on the ISP cloud device' },
          { id: 'c', label: 'Only on unused switchports' },
          { id: 'd', label: 'As close to the destination as possible' },
        ],
        marks: 5,
        correctOptionId: 'a',
        explanation: 'Placing extended ACLs near the source stops unwanted traffic early.',
      },
      {
        id: 'q9',
        topic: 'NAT/PAT',
        prompt: 'Which keyword enables many private hosts to share a single public IPv4 address using unique ports?',
        options: [
          { id: 'a', label: 'static' },
          { id: 'b', label: 'overload' },
          { id: 'c', label: 'trunk' },
          { id: 'd', label: 'passive' },
        ],
        marks: 5,
        correctOptionId: 'b',
        explanation: 'PAT (Port Address Translation) uses the overload keyword on Cisco IOS.',
      },
      {
        id: 'q10',
        topic: 'Security & Troubleshooting',
        prompt: 'Which command restricts VTY remote management strictly to encrypted SSH sessions?',
        options: [
          { id: 'a', label: 'transport input telnet ssh' },
          { id: 'b', label: 'transport input ssh' },
          { id: 'c', label: 'service ssh-only' },
          { id: 'd', label: 'enable ssh vty' },
        ],
        marks: 5,
        correctOptionId: 'b',
        explanation: 'transport input ssh disables plaintext Telnet on VTY lines.',
      },
    ],
  },
];

const PT_UPLOAD_BASE_DIR = path.join(os.tmpdir(), 'draqenor-pt-submissions');
const ALLOWED_PT_EXTENSIONS = new Set(['.pkt', '.pka', '.txt', '.cfg', '.conf']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const submissionsStore: PtSubmissionRecord[] = [];
const assessmentResultsStore: { userId: string; result: PtAssessmentResult }[] = [];

export function getPublicPacketTracerLabs(): PublicPacketTracerLab[] {
  return SERVER_PT_LABS.map(({ iosStarterConfig: _cfg, requiredConfigKeywords: _kw, ...pub }) => pub);
}

export function getPacketTracerLabById(labId: string): ServerPacketTracerLab | undefined {
  return SERVER_PT_LABS.find((l) => l.id === labId);
}

export function buildLabDownloadArtifact(
  labId: string,
  kind: 'manual' | 'config' | 'topology'
): { filename: string; contentType: string; content: string } | null {
  const lab = getPacketTracerLabById(labId);
  if (!lab) return null;

  if (kind === 'config') {
    return {
      filename: `${lab.id}-starter-ios.cfg`,
      contentType: 'text/plain; charset=utf-8',
      content: lab.iosStarterConfig,
    };
  }
  if (kind === 'topology') {
    const spec = {
      format: 'draqenor-packet-tracer-topology-spec-v1',
      notice:
        'Instructional topology blueprint for manual build inside official Cisco Packet Tracer. Not a proprietary Cisco binary .pkt file.',
      officialDownloads: CISCO_OFFICIAL_URLS.downloads,
      labId: lab.id,
      code: lab.code,
      title: lab.title,
      equipment: lab.equipment,
      topology: lab.topology,
    };
    return {
      filename: `${lab.id}.draq-pt-lab.json`,
      contentType: 'application/json; charset=utf-8',
      content: JSON.stringify(spec, null, 2),
    };
  }

  const manualMd = [
    `# DRAQENOR NETWORKING LAB — ${lab.code}: ${lab.title}`,
    `Difficulty: ${lab.difficulty} | Estimated Time: ${lab.durationMinutes} min | Level ${lab.levelNumber}`,
    '',
    '> **Official Software Notice**: Download and install Cisco Packet Tracer exclusively from Cisco Networking Academy:',
    `> - Getting Started: ${CISCO_OFFICIAL_URLS.intro}`,
    `> - Official Downloads: ${CISCO_OFFICIAL_URLS.downloads}`,
    '',
    '## Summary',
    lab.summary,
    '',
    '## Learning Objectives',
    ...lab.objectives.map((o) => `- ${o}`),
    '',
    '## Required Equipment',
    ...lab.equipment.map((e) => `- ${e}`),
    '',
    '## Step-by-Step Instructions',
    ...lab.instructions.map((s, i) => `${i + 1}. ${s}`),
    '',
    '## Configuration Tasks',
    ...lab.configurationTasks.map((t) => `- [ ] ${t}`),
    '',
    '## Starter Cisco IOS Configuration',
    '```ios',
    lab.iosStarterConfig.trim(),
    '```',
    '',
    '## Expected Outcome',
    ...lab.expectedOutcome.map((e) => `- ${e}`),
    '',
    '## Troubleshooting Checklist',
    ...lab.troubleshooting.map((t) => `- ${t}`),
    '',
    '## Submission Instructions',
    lab.submissionInstructions,
    '',
  ].join('\n');

  return {
    filename: `${lab.id}-manual.md`,
    contentType: 'text/markdown; charset=utf-8',
    content: manualMd,
  };
}

export function processPacketTracerSubmission(params: {
  userId: string;
  studentName: string;
  studentEmail?: string;
  labId: string;
  originalFileName: string;
  contentBase64: string;
}): { ok: boolean; status?: number; error?: string; submission?: PtSubmissionRecord } {
  const lab = getPacketTracerLabById(params.labId);
  if (!lab) {
    return { ok: false, status: 404, error: 'Packet Tracer lab not found.' };
  }

  const safeBaseName = path.basename(params.originalFileName || 'submission.txt').replace(/[^a-zA-Z0-9._-]/g, '_');
  const ext = path.extname(safeBaseName).toLowerCase();
  if (!ALLOWED_PT_EXTENSIONS.has(ext)) {
    return {
      ok: false,
      status: 400,
      error: 'Unsupported file type. Upload a .pkt, .pka, .txt, .cfg, or .conf file.',
    };
  }

  let buffer: Buffer;
  try {
    buffer = Buffer.from(params.contentBase64, 'base64');
  } catch {
    return { ok: false, status: 400, error: 'Invalid file encoding.' };
  }

  if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
    return { ok: false, status: 400, error: 'File must be between 1 byte and 5 MB.' };
  }

  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');

  // Safely store artifact inside confined per-user directory
  const userDir = path.resolve(PT_UPLOAD_BASE_DIR, params.userId.replace(/[^a-zA-Z0-9_-]/g, '_'));
  fs.mkdirSync(userDir, { recursive: true });
  const storedName = `${lab.id}-${Date.now()}-${safeBaseName}`;
  const resolvedPath = path.resolve(userDir, storedName);
  if (!resolvedPath.startsWith(userDir + path.sep)) {
    return { ok: false, status: 400, error: 'Invalid submission path.' };
  }
  fs.writeFileSync(resolvedPath, buffer);

  const previousAttempts = submissionsStore.filter(
    (s) => s.userId === params.userId && s.labId === lab.id
  ).length;

  let status: PtSubmissionRecord['status'] = 'pending_instructor_review';
  let completed = false;
  let validationSummary =
    'Proprietary Cisco Packet Tracer binary (.pkt/.pka) received and checksummed. Pending manual instructor evaluation inside Cisco Packet Tracer.';
  const matchedChecks: string[] = [];
  const missingChecks: string[] = [];

  if (ext === '.txt' || ext === '.cfg' || ext === '.conf') {
    const textLower = buffer.toString('utf8').toLowerCase();
    for (const kw of lab.requiredConfigKeywords) {
      if (textLower.includes(kw.toLowerCase())) {
        matchedChecks.push(kw);
      } else {
        missingChecks.push(kw);
      }
    }
    if (lab.requiredConfigKeywords.length > 0 && missingChecks.length === 0) {
      status = 'auto_checked_pass';
      completed = true;
      validationSummary = `Automated Cisco IOS config check passed (${matchedChecks.length}/${lab.requiredConfigKeywords.length} required directives detected).`;
    } else {
      status = 'auto_checked_needs_work';
      completed = false;
      validationSummary = `Automated Cisco IOS config check matched ${matchedChecks.length}/${lab.requiredConfigKeywords.length} directives. Missing: ${missingChecks.join(', ')}.`;
    }
  }

  const record: PtSubmissionRecord = {
    id: `PTS-${crypto.randomBytes(6).toString('hex').toUpperCase()}`,
    userId: params.userId,
    studentName: params.studentName,
    studentEmail: params.studentEmail,
    labId: lab.id,
    labCode: lab.code,
    labTitle: lab.title,
    attemptNumber: previousAttempts + 1,
    originalFileName: safeBaseName,
    fileExtension: ext,
    fileSizeBytes: buffer.length,
    sha256,
    submittedAt: new Date().toISOString(),
    status,
    completed,
    validationSummary,
    matchedChecks,
    missingChecks,
    instructorFeedback: null,
    reviewedBy: null,
    reviewedAt: null,
  };

  submissionsStore.unshift(record);
  return { ok: true, submission: record };
}

export function listUserPacketTracerSubmissions(userId: string): PtSubmissionRecord[] {
  return submissionsStore.filter((s) => s.userId === userId);
}

export function listAllPacketTracerSubmissionsAdmin(): PtSubmissionRecord[] {
  return [...submissionsStore];
}

export function reviewPacketTracerSubmission(
  submissionId: string,
  decision: 'approved' | 'revision_requested',
  feedback: string,
  reviewerEmail: string
): PtSubmissionRecord | null {
  const idx = submissionsStore.findIndex((s) => s.id === submissionId);
  if (idx === -1) return null;
  const updated: PtSubmissionRecord = {
    ...submissionsStore[idx],
    status: decision,
    completed: decision === 'approved',
    instructorFeedback: feedback.trim().slice(0, 800),
    reviewedBy: reviewerEmail,
    reviewedAt: new Date().toISOString(),
  };
  submissionsStore[idx] = updated;
  return updated;
}

export function getPublicPtAssessments(): PublicPtAssessment[] {
  return SERVER_PT_ASSESSMENTS.map((a) => ({
    id: a.id,
    title: a.title,
    description: a.description,
    durationMinutes: a.durationMinutes,
    passPercentage: a.passPercentage,
    totalMarks: a.totalMarks,
    questions: a.questions.map(({ correctOptionId: _c, explanation: _e, ...q }) => q),
  }));
}

export function gradePtAssessment(
  userId: string,
  assessmentId: string,
  answers: Record<string, string>
): PtAssessmentResult | null {
  const exam = SERVER_PT_ASSESSMENTS.find((a) => a.id === assessmentId);
  if (!exam) return null;

  let score = 0;
  const breakdown = exam.questions.map((q) => {
    const selected = String(answers[q.id] || '').trim().toLowerCase();
    const isCorrect = selected === q.correctOptionId;
    if (isCorrect) score += q.marks;
    return {
      questionId: q.id,
      topic: q.topic,
      correct: isCorrect,
      selectedOption: selected || 'unanswered',
      correctOption: q.correctOptionId,
      explanation: q.explanation,
    };
  });

  const percentage = Math.round((score / exam.totalMarks) * 100);
  const result: PtAssessmentResult = {
    assessmentId: exam.id,
    assessmentTitle: exam.title,
    score,
    totalMarks: exam.totalMarks,
    percentage,
    passed: percentage >= exam.passPercentage,
    submittedAt: new Date().toISOString(),
    breakdown,
  };
  assessmentResultsStore.push({ userId, result });
  return result;
}

export function getUserPtSummary(userId: string): {
  completedLabIds: string[];
  submittedLabIds: string[];
  bestScoresByAssessment: Record<string, number>;
} {
  const userSubs = submissionsStore.filter((s) => s.userId === userId);
  const completedLabIds = Array.from(new Set(userSubs.filter((s) => s.completed).map((s) => s.labId)));
  const submittedLabIds = Array.from(new Set(userSubs.map((s) => s.labId)));
  const bestScoresByAssessment: Record<string, number> = {};
  for (const entry of assessmentResultsStore) {
    if (entry.userId !== userId) continue;
    const prev = bestScoresByAssessment[entry.result.assessmentId] || 0;
    if (entry.result.percentage > prev) {
      bestScoresByAssessment[entry.result.assessmentId] = entry.result.percentage;
    }
  }
  return { completedLabIds, submittedLabIds, bestScoresByAssessment };
}
