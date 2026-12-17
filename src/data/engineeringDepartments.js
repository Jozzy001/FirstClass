// Engineering departments, each standing on its own (none is nested under another).
// The 13 B.Eng programmes follow the University of Benin Faculty of Engineering's published list
// (eng.uniben.edu; accreditation list of Oct/Nov 2022). The notes are a general guide to each field,
// written for a student choosing or settling into a department. The department's own syllabus is the final word.
export const ENGINEERING_YEARS = 5

export const ENGINEERING_DEPARTMENTS = [
  {
    id: 'agricultural',
    name: 'Agricultural Engineering',
    about: 'Brings engineering to farming and food: machines, irrigation, storage, processing and the buildings and energy that farms depend on.',
    studies: ['Farm power and machinery', 'Soil and water engineering', 'Irrigation and drainage', 'Crop processing and storage', 'Farm structures', 'Renewable energy for farms'],
    careers: ['Farm mechanisation and equipment', 'Irrigation and water-works design', 'Agro-processing and food factories', 'Grain and produce storage', 'Rural infrastructure', 'Your own agribusiness'],
    skills: ['Mechanical and soil-and-water basics', 'AutoCAD', 'GIS basics', 'Hands-on fieldwork', 'Business and costing sense']
  },
  {
    id: 'chemical',
    name: 'Chemical Engineering',
    about: 'Turns raw materials into useful products such as fuels, plastics, medicines, food and clean water, by designing and running chemical processes at large scale.',
    studies: ['Material and energy balances', 'Thermodynamics', 'Fluid flow', 'Heat and mass transfer', 'Reaction engineering', 'Process control and plant design'],
    careers: ['Process engineer in oil, gas and petrochemicals', 'Food, beverage and pharmaceutical plants', 'Water and waste treatment', 'Cement and fertiliser plants', 'Safety and environmental engineer', 'Plant manager'],
    skills: ['Strong chemistry and mathematics', 'Excel and a process simulator such as Aspen HYSYS', 'A safety-first mindset', 'Problem solving', 'Clear technical writing']
  },
  {
    id: 'civil',
    name: 'Civil Engineering',
    about: 'Designs and builds what a society runs on: roads, bridges, buildings, dams, drainage and water supply.',
    studies: ['Structural analysis', 'Soil mechanics and foundations', 'Hydraulics', 'Highway and transport engineering', 'Surveying', 'Concrete and steel design', 'Construction management'],
    careers: ['Site and construction engineer', 'Design consultant', 'Road and bridge engineer', 'Water and sanitation works', 'Project manager', 'Contractor of your own'],
    skills: ['AutoCAD and Revit', 'Structural software such as ETABS or STAAD', 'Surveying', 'Reading engineering drawings', 'Project management', 'Registration with COREN after graduation']
  },
  {
    id: 'computer',
    name: 'Computer Engineering',
    about: 'Joins hardware and software: how computers are built, how they are programmed, and how they connect to each other and to the physical world.',
    studies: ['Digital logic', 'Microprocessors and computer architecture', 'Programming and data structures', 'Operating systems', 'Computer networks', 'Embedded systems'],
    careers: ['Software developer', 'Embedded and Internet-of-Things engineer', 'Network engineer', 'Cyber security', 'Hardware and chip design', 'Data and AI engineer', 'Tech founder'],
    skills: ['Programming (Python and C or C++)', 'Git and Linux', 'Electronics basics', 'Problem solving', 'A portfolio of real projects']
  },
  {
    id: 'electrical',
    name: 'Electrical/Electronic Engineering',
    about: 'Covers electric power, electronics, communication and control: how electricity is generated and delivered, and how devices sense, compute and talk.',
    studies: ['Circuit analysis', 'Electromagnetics', 'Electrical machines', 'Power systems', 'Electronics', 'Communication systems', 'Control and instrumentation'],
    careers: ['Power generation, transmission and distribution', 'Telecommunications', 'Electronics and instrumentation', 'Oil and gas electrical work', 'Solar and renewable energy', 'Maintenance and installation'],
    skills: ['Circuit analysis', 'MATLAB', 'PLC basics', 'Prototyping and soldering', 'Safety discipline', 'Solar system design']
  },
  {
    id: 'industrial',
    name: 'Industrial Engineering',
    about: 'Makes systems of people, machines, materials and information work better: faster, cheaper, safer and with fewer mistakes.',
    studies: ['Operations research', 'Work study and ergonomics', 'Quality and reliability', 'Production planning', 'Simulation', 'Engineering economy', 'Project management'],
    careers: ['Operations and supply chain', 'Logistics', 'Quality manager', 'Process-improvement consultant', 'Project manager', 'Banks, hospitals and manufacturing firms'],
    skills: ['Excel and data analysis', 'Statistics', 'Lean and Six Sigma basics', 'Project management', 'Communication', 'Simulation tools']
  },
  {
    id: 'marine',
    name: 'Marine Engineering',
    about: 'Concerns ships and offshore vessels: their engines, propulsion and onboard systems, and the ports and yards that serve them.',
    studies: ['Marine engines and propulsion', 'Ship systems', 'Naval architecture basics', 'Thermodynamics', 'Fluid mechanics', 'Offshore engineering'],
    careers: ['Shipping lines', 'Offshore oil and gas support vessels', 'Shipyards', 'Port and maritime authorities', 'Ship surveyor or classification society', 'Some seagoing roles need extra certification'],
    skills: ['Mechanical fundamentals', 'Maritime safety training', 'CAD', 'Teamwork on long deployments', 'Clear English communication']
  },
  {
    id: 'mechanical',
    name: 'Mechanical Engineering',
    about: 'Deals with machines, engines, heat and energy: designing them, making them, and keeping them running.',
    studies: ['Mechanics', 'Thermodynamics', 'Fluid mechanics', 'Machine design', 'Heat transfer', 'Manufacturing processes', 'Materials', 'Vibration and control'],
    careers: ['Plant and maintenance engineer', 'Design engineer', 'Air-conditioning and refrigeration', 'Power plants', 'Automotive', 'Oil and gas equipment', 'Manufacturing'],
    skills: ['SolidWorks or AutoCAD', 'Engineering drawing', 'Workshop practice', 'Strong maths and physics', 'Basic CFD or FEA', 'Maintenance planning']
  },
  {
    id: 'mechatronics',
    name: 'Mechatronics Engineering',
    about: 'Mixes mechanical design, electronics and software to build smart machines such as robots and automated production lines.',
    studies: ['Sensors and actuators', 'Microcontrollers', 'Control systems', 'Robotics', 'PLC and automation', 'Mechanical design', 'Electronics'],
    careers: ['Automation and controls engineer', 'Robotics', 'Factory automation', 'Instrumentation', 'Embedded systems', 'Smart-device and drone development'],
    skills: ['Arduino and microcontroller programming', 'C and Python', 'PLC programming', 'CAD', 'Circuit basics', 'Thinking in systems']
  },
  {
    id: 'metallurgical',
    name: 'Metallurgical and Materials Engineering',
    about: 'Studies metals, ceramics, polymers and composites: how to extract them, shape them, test them and stop them from failing.',
    studies: ['Extractive metallurgy', 'Physical metallurgy', 'Materials testing', 'Corrosion', 'Heat treatment', 'Casting and welding', 'Polymers and ceramics'],
    careers: ['Steel and foundry industry', 'Corrosion and integrity in oil and gas', 'Quality and non-destructive testing', 'Manufacturing', 'Cement and ceramics', 'Research'],
    skills: ['Laboratory and testing skills', 'Microscopy basics', 'Chemistry', 'Reading material standards', 'Welding inspection training', 'Data analysis']
  },
  {
    id: 'petroleum',
    name: 'Petroleum Engineering',
    about: 'Finds and produces oil and gas: studying the rock below, drilling the wells and getting the fluids to the surface.',
    studies: ['Reservoir engineering', 'Drilling engineering', 'Production engineering', 'Well logging', 'Geology for engineers', 'Gas processing', 'Petroleum economics'],
    careers: ['Oil and gas operators', 'Service companies', 'Drilling, reservoir and production engineer', 'Regulators', 'Energy consultancy'],
    skills: ['Strong maths and physics', 'Excel', 'Reservoir and well software', 'Health and safety awareness', 'Interest in the energy transition (gas and renewables)', 'Stamina for fieldwork']
  },
  {
    id: 'production',
    name: 'Production Engineering',
    about: 'Plans and runs manufacturing so that things are made well, on time and at the right cost.',
    studies: ['Manufacturing processes', 'Machine tools', 'Production planning and control', 'Quality control', 'Work study', 'Engineering design', 'Operations research'],
    careers: ['Production or plant manager', 'Quality engineer', 'Operations and supply chain', 'Manufacturing start-up', 'Maintenance planning'],
    skills: ['Excel', 'Lean and Six Sigma basics', 'CAD', 'Leadership', 'Cost analysis', 'Workshop practice']
  },
  {
    id: 'structural',
    name: 'Structural Engineering',
    about: 'Analyses and designs structures so they carry their loads safely: buildings, bridges, towers and offshore platforms.',
    studies: ['Structural analysis', 'Reinforced concrete design', 'Steel design', 'Foundations', 'Structural dynamics', 'Materials', 'Wind and earthquake loading'],
    careers: ['Structural designer in a consulting firm', 'Building and bridge design', 'Structural inspection', 'Offshore and oil and gas structures', 'Forensic investigation of failures'],
    skills: ['ETABS, SAP2000 or STAAD', 'Matrix methods in maths', 'Design codes', 'Checking results by hand', 'AutoCAD and Revit']
  }
]

const norm = (s) => String(s || '').toLowerCase().replace(/engineering/g, '').replace(/[^a-z]/g, '')

/** The engineering department a saved or typed name refers to, or null ("Chemical", "chemical engineering" both match). */
export function matchEngineeringDepartment(name) {
  const n = norm(name)
  if (!n) return null
  return ENGINEERING_DEPARTMENTS.find((d) => norm(d.name) === n) || null
}

/** Faculties that show a department picker, with their lists. */
export const DEPARTMENT_PICKER = { Engineering: ENGINEERING_DEPARTMENTS }
export const hasDepartmentPicker = (faculty) => !!DEPARTMENT_PICKER[faculty]
