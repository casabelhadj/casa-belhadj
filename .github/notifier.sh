#!/usr/bin/env bash
# Envoie une notification ntfy pour chaque nouvelle commande.
# Compare le compteur public des commandes (Firestore) au dernier numéro déjà annoncé (last.txt).
# Le nom ntfy est public : n'envoyer que le numéro de commande, jamais les coordonnées du client.
set -euo pipefail
TOPIC="${TOPIC:-casabelhadj-8feb9b92d2}"
COUNTER="https://firestore.googleapis.com/v1/projects/casa-belhadj/databases/(default)/documents/counters/orders"

send() { # titre, message
  jq -n --arg t "$TOPIC" --arg a "$1" --arg m "$2" \
    '{topic:$t,title:$a,message:$m,click:"https://casabelhadj.com/#admin/commandes",tags:["shopping_cart"],priority:5}' |
    curl -fsS --retry 3 --max-time 30 -o /dev/null -d @- https://ntfy.sh/
}

next="${NEXT:-$(curl -fsS --retry 3 --max-time 30 "$COUNTER" | jq -r '.fields.next.integerValue')}"
[[ "$next" =~ ^[0-9]+$ ]] || { echo "Compteur illisible : $next"; exit 1; }
last="$(cat last.txt 2>/dev/null || true)"

if ! [[ "$last" =~ ^[0-9]+$ ]]; then
  send "CASA BELHADJ" "Notifications activées. Vous serez prévenu à chaque nouvelle commande."
elif (( next - last > 5 )); then
  send "$((next - last)) nouvelles commandes" "De CB-$last à CB-$((next - 1)). Touchez pour les voir."
else
  for ((n = last; n < next; n++)); do
    send "Nouvelle commande CB-$n" "Touchez pour voir le client et les articles."
  done
fi
echo "Dernier numéro annoncé : ${last:-aucun}, prochain : $next"
echo "$next" > last.txt
if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
  echo "next=$next" >> "$GITHUB_OUTPUT"
  [[ "$last" == "$next" ]] && echo "changed=false" >> "$GITHUB_OUTPUT" || echo "changed=true" >> "$GITHUB_OUTPUT"
fi
