from pathlib import Path

path = Path("apps/web/public/art")
designs = {
    "base": '<rect x="13" y="13" width="70" height="70" rx="8" fill="url(#steel)" stroke="#b9c9d7"/><circle cx="48" cy="48" r="25" fill="#304964" stroke="#b4c7d7" stroke-width="2"/><circle cx="48" cy="48" r="14" fill="#0e1d30" stroke="#809cb4"/><path d="M48 36v24M36 48h24" stroke="#a8c3d8"/>',
    "servo": '<rect x="20" y="10" width="56" height="74" rx="8" fill="url(#steel)" stroke="#a8bed4"/><path d="M24 47h48m-48 7h48m-48 7h48m-48 7h48m-48 7h48" stroke="#22384f" stroke-width="3"/><circle cx="48" cy="32" r="17" fill="#273b52" stroke="#aac0d4" stroke-width="2"/><circle cx="48" cy="32" r="7" fill="url(#steel)"/><path d="M75 54h8v14h-8" fill="#121b28" stroke="#e3a943"/>',
    "encoder": '<circle cx="48" cy="47" r="34" fill="url(#steel)" stroke="#97b1c8" stroke-width="2"/><circle cx="48" cy="47" r="23" fill="#14283e" stroke="#7790a6" stroke-dasharray="3 3" stroke-width="3"/><circle cx="48" cy="47" r="8" fill="url(#steel)"/><path d="M76 54h11v12H76" fill="#263b53" stroke="#59bfab"/>',
    "link1": '<rect x="7" y="34" width="82" height="28" rx="14" fill="url(#amber)" stroke="#ffe9ad"/><path d="M23 39h50M23 56h50" stroke="#ffdf90"/><circle cx="22" cy="48" r="8" fill="#22374a" stroke="#aabccf"/><circle cx="74" cy="48" r="8" fill="#22374a" stroke="#aabccf"/>',
    "link2": '<rect x="12" y="36" width="72" height="24" rx="12" fill="url(#steel)" stroke="#c3d1de"/><path d="M28 40h40" stroke="#e8edf0"/><circle cx="25" cy="48" r="7" fill="#263a50" stroke="#aabccf"/><circle cx="71" cy="48" r="7" fill="#263a50" stroke="#aabccf"/>',
    "gripper": '<rect x="29" y="15" width="38" height="53" rx="7" fill="url(#steel)" stroke="#b9cedb"/><rect x="36" y="24" width="24" height="25" rx="3" fill="#273d55"/><path d="M32 62 20 75v10h9v-8l9-9m26-6 12 13v10h-9v-8l-9-9" fill="#b6c5d2" stroke="#778fa6"/>',
    "conveyor": '<rect x="7" y="23" width="82" height="50" rx="7" fill="url(#steel)" stroke="#c3d6e3"/><rect x="13" y="31" width="70" height="34" rx="4" fill="#16283d"/><path d="M20 33v30m7-30v30m7-30v30m7-30v30m7-30v30m7-30v30m7-30v30m7-30v30m7-30v30" stroke="#435a70"/><path d="M13 26h70M13 70h70" stroke="#d5e1ea"/>',
    "sensor": '<rect x="19" y="29" width="55" height="38" rx="5" fill="url(#amber)" stroke="#fbe1b6"/><rect x="26" y="35" width="37" height="26" rx="4" fill="#263a4d"/><circle cx="43" cy="48" r="7" fill="#0d191e" stroke="#52e1bb" stroke-width="2"/><path d="M73 42h11v12H73" fill="url(#steel)"/><circle cx="58" cy="43" r="2" fill="#62dbc0"/>',
    "controller": '<rect x="10" y="22" width="76" height="52" rx="5" fill="url(#steel)" stroke="#bbcbd6"/><rect x="17" y="28" width="62" height="38" rx="4" fill="#263b52"/><rect x="22" y="34" width="39" height="13" rx="2" fill="#102c36" stroke="#527d86"/><path d="M27 41h27" stroke="#72e1c5" stroke-dasharray="3 2"/><path d="M25 54v8m7-8v8m7-8v8m7-8v8m7-8v8m7-8v8m7-8v8m7-8v8" stroke="#91abc0" stroke-width="3"/><circle cx="69" cy="40" r="3" fill="#73e7aa"/>',
    "drive": '<rect x="25" y="10" width="46" height="77" rx="5" fill="url(#steel)" stroke="#bdd1df"/><rect x="31" y="17" width="34" height="60" rx="3" fill="#27384a"/><rect x="36" y="23" width="24" height="14" rx="2" fill="#122332" stroke="#557790"/><path d="M39 30h18" stroke="#e2a44d" stroke-dasharray="2 2"/><path d="M35 47h26m-26 6h26m-26 6h26m-26 6h26" stroke="#86a0b7"/><path d="M36 82h24" stroke="#dcaa60" stroke-width="4" stroke-dasharray="3 3"/>',
    "supply": '<rect x="22" y="12" width="52" height="72" rx="6" fill="url(#steel)" stroke="#c7d7e5"/><path d="M29 23h38m-38 7h38m-38 7h38m-38 7h38m-38 7h38m-38 7h38" stroke="#32475a" stroke-dasharray="4 3" stroke-width="3"/><rect x="29" y="64" width="38" height="13" rx="2" fill="#233952"/><path d="M34 70h29" stroke="#9fb9cc" stroke-width="4" stroke-dasharray="4 3"/>',
    "estop": '<rect x="18" y="18" width="60" height="60" rx="8" fill="url(#amber)" stroke="#ffe4ab"/><circle cx="48" cy="48" r="24" fill="#732929" stroke="#7b331b"/><circle cx="48" cy="44" r="21" fill="url(#red)" stroke="#fb8c81"/><path d="M38 43h20" stroke="#ffbaa3" stroke-width="2"/>',
    "scope": '<rect x="10" y="21" width="76" height="54" rx="6" fill="url(#steel)" stroke="#c8dbea"/><rect x="17" y="27" width="47" height="32" rx="3" fill="#102a36" stroke="#617c90"/><path d="M21 47h8v-9h13v9h8v-9h10" fill="none" stroke="#6de5c3" stroke-width="2"/><circle cx="73" cy="37" r="5" fill="#1b3045" stroke="#b1c2d2"/><circle cx="73" cy="53" r="5" fill="#1b3045" stroke="#b1c2d2"/><path d="M22 67h37" stroke="#263e55" stroke-dasharray="4 3" stroke-width="3"/>',
}

defs = '<defs><linearGradient id="steel" x2="0" y2="1"><stop stop-color="#c1d3e3"/><stop offset=".35" stop-color="#829aaf"/><stop offset="1" stop-color="#3e566f"/></linearGradient><linearGradient id="amber" x2="0" y2="1"><stop stop-color="#ffde85"/><stop offset=".45" stop-color="#e7ac40"/><stop offset="1" stop-color="#976124"/></linearGradient><linearGradient id="red" x2="0" y2="1"><stop stop-color="#fd8478"/><stop offset="1" stop-color="#ad252c"/></linearGradient></defs>'
for name, markup in designs.items():
    bolts = (
        ""
        if name in ["encoder", "link1", "link2", "gripper", "conveyor", "sensor"]
        else (
            '<g fill="#839cad" stroke="#304051" stroke-width=".5"><circle cx="29" cy="24" r="2"/><circle cx="67" cy="24" r="2"/><circle cx="29" cy="70" r="2"/><circle cx="67" cy="70" r="2"/></g>'
            if name == "base"
            else ""
        )
    )
    (path / f"{name}.svg").write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" role="img" aria-label="{name}">{defs}{markup}{bolts}</svg>\n'
    )
