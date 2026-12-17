# Python 3.14 with the packages programs import most (requirements.in): a run
# has no network to install them from.
#
# Every run is a fresh container with a read-only filesystem, so bytecode that
# isn't here is compiled again on every run. The official image ships none for
# the standard library, so it's compiled here too, for every program's sake.
# unchecked-hash: the files never change, so Python needn't check that they
# haven't.
FROM python:3.14.8-slim
COPY requirements.txt /tmp/requirements.txt
# Prebuilt wheels only, so installing a package never runs its code, each
# checked against its hash. The packages' own tests are a fifth of their size.
RUN pip install --root-user-action=ignore --disable-pip-version-check --no-cache-dir --no-compile \
        --only-binary :all: --no-deps --require-hashes -r /tmp/requirements.txt \
    && rm /tmp/requirements.txt \
    && find /usr/local/lib/python3.14/site-packages -type d -name tests -prune -exec rm -rf {} + \
    && python3 -m compileall -q -j 0 --invalidation-mode unchecked-hash /usr/local/lib/python3.14
# Fails the build if any of them doesn't load
RUN python3 -c "import bs4, lxml.etree, numpy, openpyxl, pandas, PIL.Image, scipy.stats, sklearn.ensemble, sympy, yaml"
# One thread each for numpy's and scikit-learn's math: a run gets one CPU, and
# by default they start a thread for every CPU of the host
ENV OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
