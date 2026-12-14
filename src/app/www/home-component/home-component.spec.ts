import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Board } from '../../models/board.model';
import { Grid } from '../../models/grid.model';
import { HomeComponent } from './home-component';

describe('HomeComponent', () => {
  let component: HomeComponent;
  let fixture: ComponentFixture<HomeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(HomeComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render grids with absolute world coordinates', () => {
    component.resetGame();

    const originGrid = component.renderedGrids.find((item) => item.grid.gridRow === 0 && item.grid.gridCol === 0);
    expect(originGrid).toBeDefined();
    expect(originGrid?.left).toBe(0);
    expect(originGrid?.top).toBe(0);

    const leftNeighbor = component.renderedGrids.find((item) => item.grid.gridRow === 0 && item.grid.gridCol === -1);
    expect(leftNeighbor).toBeDefined();
    expect(leftNeighbor?.left).toBe(-component.chunkWidthPx);
    expect(leftNeighbor?.top).toBe(0);
  });

  it('should toggle a flag on a hidden cell', () => {
    component.resetGame();
    const event = { preventDefault: () => undefined } as MouseEvent;

    component.toggleFlag(event, 0, 0, 0, 0);
    expect(Board.grids[0][0].board[0][0].isFlagged).toBe(true);

    component.toggleFlag(event, 0, 0, 0, 0);
    expect(Board.grids[0][0].board[0][0].isFlagged).toBe(false);
  });

  it('should reveal the matching cell in the adjacent grid during flood reveal', () => {
    const leftGrid = new Grid(0, 0, 3, 3, 0);
    const rightGrid = new Grid(0, 1, 3, 3, 0);
    const topRightGrid = new Grid(-1, 1, 3, 3, 0);
    const allGrids = {
      0: { 0: leftGrid, 1: rightGrid },
      '-1': { 1: topRightGrid },
    } as unknown as Record<number, Record<number, Grid>>;

    const revealedCount = leftGrid.revealArea(0, 2, allGrids);

    expect(revealedCount).toBeGreaterThan(0);
    expect(rightGrid.board[0][0].isRevealed).toBe(true);
    expect(topRightGrid.board[2][0].isRevealed).toBe(true);
  });

  it('should propagate flood reveal and unlock neighbor grid when chording an empty neighbor', () => {
    const leftGrid = new Grid(0, 0, 3, 3, 0);
    const rightGrid = new Grid(0, 1, 3, 3, 0);
    leftGrid.unlocked = true;
    leftGrid.board[0][1].isMine = true;
    leftGrid.board[0][2].isRevealed = true;
    leftGrid.board[0][1].isFlagged = true;

    const allGrids = {
      0: { 0: leftGrid, 1: rightGrid },
    } as unknown as Record<number, Record<number, Grid>>;
    leftGrid.calculateAdjacentMines(allGrids);

    const result = leftGrid.revealCell(0, 2, allGrids);

    expect(result.action).toBe('chord');
    expect(result.exploded).toBe(false);
    expect(rightGrid.unlocked).toBe(true);
    expect(rightGrid.board[0][0].isRevealed).toBe(true);
    expect(rightGrid.board[2][2].isRevealed).toBe(true);
  });

  it('should count exploded mines in neighboring grids and report chord explosions', () => {
    const leftGrid = new Grid(0, 0, 3, 3, 0);
    const rightGrid = new Grid(0, 1, 3, 3, 0);
    leftGrid.unlocked = true;
    rightGrid.unlocked = true;

    rightGrid.board[0][0].isMine = true;
    rightGrid.board[0][0].isRevealed = true;
    rightGrid.board[1][0].isMine = true;
    leftGrid.board[0][2].isRevealed = true;

    const allGrids = {
      0: { 0: leftGrid, 1: rightGrid },
    } as unknown as Record<number, Record<number, Grid>>;
    leftGrid.calculateAdjacentMines(allGrids);

    expect(leftGrid.countAdjacentFlagsAndExplodedMines(0, 2, allGrids)).toBe(1);

    // Wrongly flag a safe neighbor so total (1 exploded + 1 flag = 2) triggers chording onto the unflagged mine
    leftGrid.board[0][1].isFlagged = true;
    const result = leftGrid.revealCell(0, 2, allGrids);

    expect(result.action).toBe('chord');
    expect(result.exploded).toBe(true);
    expect(rightGrid.board[1][0].isRevealed).toBe(true);
  });

  function expectZeroCellsFullyPropagated(): void {
    for (const grid of Board.allGrids) {
      if (!grid.unlocked) {
        continue;
      }
      for (let r = 0; r < grid.rows; r += 1) {
        for (let c = 0; c < grid.cols; c += 1) {
          const cell = grid.board[r][c];
          if (!cell.isRevealed || cell.isMine || cell.adjacentMines !== 0) {
            continue;
          }
          for (let nr = Math.max(0, r - 1); nr <= Math.min(grid.rows - 1, r + 1); nr += 1) {
            for (let nc = Math.max(0, c - 1); nc <= Math.min(grid.cols - 1, c + 1); nc += 1) {
              const neighbor = grid.board[nr][nc];
              if (!neighbor.isMine && !neighbor.isFlagged) {
                expect(neighbor.isRevealed).toBe(true);
              }
            }
          }
          for (const { gridRow, gridCol, cells } of grid.getNeighboringGridCells(r, c, Board.grids)) {
            for (const { cellRow, cellCol } of cells) {
              const neighbor = Board.grids[gridRow][gridCol].getCell(cellRow, cellCol)!;
              if (!neighbor.isMine && !neighbor.isFlagged) {
                expect(neighbor.isRevealed).toBe(true);
              }
            }
          }
        }
      }
    }
  }

  it('should continue propagating through 0 cells after unlocking a new 8x8 grid', () => {
    component.resetGame();

    const origin = Board.grids[0][0];
    const east = Board.grids[0][1];
    for (const g of Board.allGrids) {
      for (const row of g.board) {
        for (const cell of row) {
          cell.isMine = false;
        }
      }
    }
    east.board[7][7].isMine = true;
    origin.calculateAdjacentMines(Board.grids);

    component.revealCell(0, 0, 0, 7);

    expect(east.unlocked).toBe(true);
    expectZeroCellsFullyPropagated();
  });

  it('should never leave unrevealed neighbors around any revealed 0 cell across random boards', () => {
    for (let trial = 0; trial < 20; trial += 1) {
      component.resetGame();

      for (let step = 0; step < 3; step += 1) {
        const unlockedGrids = Array.from(Board.allGrids).filter((g) => g.unlocked);
        for (const g of unlockedGrids) {
          for (let r = 0; r < g.rows; r += 1) {
            for (let c = 0; c < g.cols; c += 1) {
              const cell = g.board[r][c];
              if (!cell.isMine && !cell.isRevealed && cell.adjacentMines === 0) {
                component.revealCell(g.gridRow, g.gridCol, r, c);
              }
            }
          }
        }
      }

      expectZeroCellsFullyPropagated();
    }
  });
});
