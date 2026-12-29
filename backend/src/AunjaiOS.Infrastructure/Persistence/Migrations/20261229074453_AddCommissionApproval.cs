using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AunjaiOS.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddCommissionApproval : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ix_commission_runs_job_id",
                table: "commission_runs");

            migrationBuilder.CreateTable(
                name: "monthly_payments",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    due_date = table.Column<DateOnly>(type: "date", nullable: false),
                    amount = table.Column<decimal>(type: "numeric(12,2)", precision: 12, scale: 2, nullable: false),
                    approved_by_user_id = table.Column<Guid>(type: "uuid", nullable: true),
                    approved_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_monthly_payments", x => x.id);
                });

            migrationBuilder.CreateIndex(
                name: "ix_commission_runs_job_id",
                table: "commission_runs",
                column: "job_id",
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "ix_commission_runs_period_start",
                table: "commission_runs",
                column: "period_start");

            migrationBuilder.CreateIndex(
                name: "ix_monthly_payments_due_date_user_id_name",
                table: "monthly_payments",
                columns: new[] { "due_date", "user_id", "name" },
                unique: true,
                filter: "is_deleted = false");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "monthly_payments");

            migrationBuilder.DropIndex(
                name: "ix_commission_runs_job_id",
                table: "commission_runs");

            migrationBuilder.DropIndex(
                name: "ix_commission_runs_period_start",
                table: "commission_runs");

            migrationBuilder.CreateIndex(
                name: "ix_commission_runs_job_id",
                table: "commission_runs",
                column: "job_id");
        }
    }
}
