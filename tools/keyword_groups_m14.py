# Keyword groups for Module 14 (Propulsion).
# Each group: (id, title, regex). A question goes to the FIRST group whose
# regex matches its question text; if none match, the question text plus its
# correct answer is tried in the same order. Edit the order to change priority.

MODULE = {
    "no": "14",
    "name": "Propulsion",
    "sources": [
        "aircraft-dgca-m14-01-turbine-engines.html",
        "aircraft-dgca-m14-02-engine-indicating-systems.html",
        "aircraft-dgca-m14-03-starting-and-ignition-systems.html",
    ],
    "out": "aircraft-dgca-m14-keywords.html",
    "search_hint": "PMA, thermocouple, Level A",
    "questions_page": "aircraft-dgca-m14-questions.html",
}

GROUPS = [
    ("ats", "Air turbine starters", r"air turbine starter|\bats\b|air starter|bleed air for engine start|starter system air|which starter gives"),
    ("fadec", "FADEC", r"(?<!non )\bfadecs?\b|full authority|rating plug|programming plug|power lever resolver"),
    ("eec", "EEC (Electronic Engine Control)", r"\beec\b|electronic engine control"),
    ("fuel-metering", "HMU, FMU and fuel metering", r"\bhmu\b|\bfmu\b|\bfmv\b|metering|fuel control|jet fuel control|flow type|burners|power is adjusted"),
    ("fuel-pump", "Fuel pumps, filters and heaters", r"fuel pump|\bpump\b|fuel heater|fuel filter|camplate"),
    ("fuel-flow", "Fuel flow and fuel quantity indication", r"fuel flow|fuel quantity|flow meter|flow transmitter|flow measuring|permeability of fuel"),
    ("laws", "Laws, theories and cycles", r"newton|charles|brayton|seebeck|heat energy converted|(?<!start )\bcycle\b|equal and opposite|balloon|mass flow|divergent duct|convergent nozzle|black art"),
    ("heat", "Heat and temperature scales", r"celsius|fahrenheit|\bkelvin\b|0 k =|fundamental interval|melting point|equilibrium|hotness|heat energy|heat is|transfer of heat|quantity of heat|fixed points"),
    ("pyrometer", "Radiation pyrometry", r"radiation|pyromet"),
    ("thermocouple", "Thermocouples and EGT", r"thermocouple|\begt\b|\bjpt\b|\bcht\b|chromel|alumel|cold junction|hot junction|manganin|ballast resistor|compensating resistor|exhaust gas temp|turbine temperature|cylinder head temp"),
    ("ratiometer", "Ratiometers and resistance thermometers", r"ratio ?meter|resistance bulb|oil temperature|temperature indicat|temperature probe|electrical thermometer|temperature measurement|measuring temperature|temperature compensation|decade box"),
    ("synchroscope", "Synchroscope", r"synchroscope|manual adjustment of engine speed"),
    ("tacho", "Tachometers and speed probes", r"tacho|percentage rpm|speed probe|phonic|drag cup|engine speed|speed measured|speed is measured|fixed pitch propeller|n1 and n2"),
    ("epr", "EPR (Engine Pressure Ratio)", r"\bepr\b|engine pressure ratio"),
    ("torque", "Torque measurement", r"torque"),
    ("manifold", "Manifold and boost pressure", r"manifold|boost"),
    ("oil", "Oil pressure and oil quantity", r"\boil\b"),
    ("thrust-ind", "Thrust indication and reversers", r"thrust (in|produced)|thrust reverser|reverse thrust"),
    ("eicas", "EICAS, displays and alert levels", r"eicas|level a|compact (display|format)|event record|instrument scale|maximum range|loop monitor"),
    ("vibration", "Vibration monitoring", r"vibrat"),
    ("fire", "Fire detection", r"fire (wire|detect)"),
    ("pressure-ind", "Pressure transmitters", r"piezo|synchro pressure|strain gauge"),
    ("starter-gen", "Starter generators", r"starter generator|starter-generator|shunt winding|series winding|series c "),
    ("starting", "Engine starting", r"start|initially rotates|self sustaining"),
    ("ign-maint", "Igniter and ignition lead maintenance", r"igniter|ignition lead|ignition maintenance|ignition system igniter"),
    ("ignition", "Ignition systems and exciters", r"ignition|exciter|capacitor|heiu|discharge|combustion is self"),
    ("spool", "Spools, shafts and drives", r"spool|\bn1\b|\bn2\b|two independent|fan is driven|fan on a turbofan|fan of turbofan|fan driven|hp compressor is (powered|driven)"),
    ("compressor", "Compressors and inlet guide vanes", r"compressor|guide vane|engine stage|\bstators?\b"),
    ("turbine", "Turbines and turbine blades", r"turbine blade|turbine stage|stage of a turbine|free turbine|turbine speed|turbine construction|shroud"),
    ("combustion", "Combustion chambers", r"combust|burned"),
    ("bleed", "Bleed air and anti-icing", r"bleed|de-icing|anti-icing"),
    ("intake-exhaust", "Intakes, nozzles and exhaust", r"intake|inlet|nozzle|exhaust|shock wave|\bpt7\b"),
    ("engine-types", "Engine types (turbojet, turbofan, turboprop, turboshaft)", r"turbojet|turbofan|turboprop|turboshaft|bypass|helicopter|800mph|ramjet|after ?fire|torque producing|propell|feather|eshp|pitch"),
    ("general", "General gas turbine principles", r"."),
]

# Questions whose wording would land them in the wrong group.
# Key: a piece of the question text (case-insensitive). Value: group id.
OVERRIDES = {
    "comprises which three main sections": "general",
    "highest gas pressure occur": "compressor",
    "starting flexibility and improved high-altitude": "compressor",
    "in a gas turbine": "laws",
}

# Order the keywords appear on the page (matching order above is separate).
DISPLAY_ORDER = [
    "fadec", "eec", "fuel-metering", "fuel-pump", "fuel-flow",
    "laws", "heat", "general", "engine-types",
    "compressor", "spool", "combustion", "turbine", "intake-exhaust", "bleed",
    "thermocouple", "ratiometer", "pyrometer", "tacho", "synchroscope",
    "epr", "torque", "manifold", "oil", "pressure-ind", "thrust-ind",
    "eicas", "vibration", "fire",
    "starting", "ats", "starter-gen", "ignition", "ign-maint",
]
