# A data release: the dump Harvester prepared, what it must contain (data.json), and the script
# that restores it into a new database next to the current one. It runs once and exits; the
# deployment (Ansible) then points the API at the new database. Built by Harvester
# (`make release-data`) or locally (`make prod-data`), with the dump and data.json in the context.
FROM postgres:16.15-bookworm

COPY --chmod=755 restore.sh /usr/local/bin/restore.sh
COPY --chown=postgres:postgres postupay.dump data.json /data/

USER postgres
ENTRYPOINT ["restore.sh"]
