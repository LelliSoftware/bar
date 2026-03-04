## Packages
qrcode.react | Generazione dei QR code per i clienti
html5-qrcode | Scansione dei QR code nel punto cassa (POS)
lucide-react | Icone per l'interfaccia
clsx | Utilità per classi CSS
tailwind-merge | Utilità per unire classi Tailwind
date-fns | Formattazione delle date

## Notes
- Il POS utilizza la fotocamera per scansionare i QR code (richiede permessi e contesto sicuro/HTTPS).
- Gestione di un fallback per l'inserimento manuale del PIN nel POS in caso di fotocamera non disponibile.
- Tutti gli importi sono gestiti in centesimi sul backend, le funzioni di utility sul frontend gestiscono la conversione e formattazione in Euro.
