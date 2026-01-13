import { useEffect, useRef, useState } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { OverlayPanel } from 'primereact/overlaypanel';
import { InputNumber } from 'primereact/inputnumber';
import { Button } from 'primereact/button';
import { ProgressSpinner } from 'primereact/progressspinner';
import { Message } from 'primereact/message';

import type { Artwork } from './types/artwork';
import { fetchArtworks } from './api/artworksApi';

function App() {
  // ---------- DATA STATE ----------
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [page, setPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rowsPerPage = 12;

  // ---------- ROW SELECTION STATE ----------
  const selectedIds = useRef<Set<number>>(new Set());
  const deselectedIds = useRef<Set<number>>(new Set());

  const [renderTick, setRenderTick] = useState(0);

  // ---------- OVERLAY STATE ----------
  const overlayRef = useRef<OverlayPanel>(null);
  const [selectCount, setSelectCount] = useState<number | null>(null);

  // ---------- DATA FETCH ----------
  useEffect(() => {
    setLoading(true);
    setError(null);

    fetchArtworks(page)
      .then((response) => {
        setArtworks(response.data);
        setTotalRecords(response.pagination.total);
      })
      .catch(() => {
        setError('Failed to load artworks. Please try again.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [page]);

  // ---------- SELECTION HELPERS ----------
  const isRowSelected = (id: number): boolean =>
    selectedIds.current.has(id) &&
    !deselectedIds.current.has(id);

  const onRowToggle = (artwork: Artwork, checked: boolean) => {
    if (checked) {
      selectedIds.current.add(artwork.id);
      deselectedIds.current.delete(artwork.id);
    } else {
      deselectedIds.current.add(artwork.id);
      selectedIds.current.delete(artwork.id);
    }
    setRenderTick((v) => v + 1);
  };

  // ---------- PHASE 5 ----------
  const selectAllCurrentPage = () => {
    artworks.forEach((a) => {
      selectedIds.current.add(a.id);
      deselectedIds.current.delete(a.id);
    });
    setRenderTick((v) => v + 1);
  };

  const deselectAllCurrentPage = () => {
    artworks.forEach((a) => {
      deselectedIds.current.add(a.id);
      selectedIds.current.delete(a.id);
    });
    setRenderTick((v) => v + 1);
  };

  // ---------- PHASE 6 ----------
  const handleCustomSelect = () => {
    if (!selectCount || selectCount <= 0) return;

    // Hard reset for current page
    artworks.forEach((a) => {
      selectedIds.current.delete(a.id);
      deselectedIds.current.delete(a.id);
    });

    const limit = Math.min(selectCount, artworks.length);
    for (let i = 0; i < limit; i++) {
      selectedIds.current.add(artworks[i].id);
    }

    setRenderTick((v) => v + 1);
    setSelectCount(null);
    overlayRef.current?.hide();
  };

  // ---------- DERIVED VALUES ----------
  const totalSelected =
    selectedIds.current.size - deselectedIds.current.size;

  const noData = artworks.length === 0;

  // ---------- UI ----------
  return (
    <div style={{ padding: '2rem' }}>
      <h2>Art Institute of Chicago – Artworks</h2>

      {/* ERROR STATE */}
      {error && (
        <Message
          severity="error"
          text={error}
          style={{ marginBottom: '1rem' }}
        />
      )}

      {/* TOP BAR */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginBottom: '0.75rem',
          alignItems: 'center',
        }}
      >
        <strong>Selected: {totalSelected} rows</strong>

        <div>
          <Button
            label="Select All (Current Page)"
            onClick={selectAllCurrentPage}
            disabled={noData}
            className="p-button-sm"
            style={{ marginRight: '0.5rem' }}
          />
          <Button
            label="Deselect All (Current Page)"
            onClick={deselectAllCurrentPage}
            disabled={noData}
            className="p-button-sm"
            style={{ marginRight: '0.5rem' }}
          />
          <Button
            label="Custom Select"
            disabled={noData}
            className="p-button-sm"
            onClick={(e) => overlayRef.current?.toggle(e)}
          />
        </div>
      </div>

      {/* CUSTOM SELECTION OVERLAY */}
      <OverlayPanel ref={overlayRef}>
        <div style={{ width: '200px' }}>
          <label>Select first N rows</label>
          <InputNumber
            value={selectCount}
            onValueChange={(e) =>
              setSelectCount(e.value ?? null)
            }
            min={1}
            showButtons
            style={{ width: '100%', marginTop: '0.5rem' }}
          />
          <Button
            label="Apply"
            onClick={handleCustomSelect}
            style={{ marginTop: '0.75rem', width: '100%' }}
          />
        </div>
      </OverlayPanel>

      {/* LOADING STATE */}
      {loading && (
        <div style={{ textAlign: 'center', marginTop: '2rem' }}>
          <ProgressSpinner />
        </div>
      )}

      {/* DATA TABLE */}
      {!loading && !error && (
        <DataTable
          key={renderTick}
          value={artworks}
          paginator
          lazy
          rows={rowsPerPage}
          totalRecords={totalRecords}
          first={(page - 1) * rowsPerPage}
          onPage={(e) => {
            if (e.page !== undefined) {
              setPage(e.page + 1);
            }
          }}
          currentPageReportTemplate="Showing {first} to {last} of {totalRecords} entries"
          paginatorTemplate="PrevPageLink PageLinks NextPageLink CurrentPageReport"
          responsiveLayout="scroll"
        >
          <Column
            header=""
            body={(rowData: Artwork) => (
              <input
                type="checkbox"
                checked={isRowSelected(rowData.id)}
                onChange={(e) =>
                  onRowToggle(rowData, e.target.checked)
                }
              />
            )}
          />

          <Column field="title" header="Title" />
          <Column field="place_of_origin" header="Place of Origin" />
          <Column field="artist_display" header="Artist" />
          <Column field="inscriptions" header="Inscriptions" />
          <Column field="date_start" header="Start Date" />
          <Column field="date_end" header="End Date" />
        </DataTable>
      )}
    </div>
  );
}

export default App;
