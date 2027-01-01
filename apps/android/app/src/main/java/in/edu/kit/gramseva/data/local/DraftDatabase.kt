package `in`.edu.kit.gramseva.data.local

import android.content.Context
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "complaint_drafts")
data class ComplaintDraftEntity(
    @PrimaryKey(autoGenerate = true) val id: Int = 0,
    val title: String,
    val categoryId: Int,
    val description: String,
    val village: String,
    val address: String,
    val priority: String,
    val latitude: Double?,
    val longitude: Double?,
    val updatedAt: Long = System.currentTimeMillis()
)

@Dao
interface ComplaintDraftDao {
    @Query("SELECT * FROM complaint_drafts ORDER BY updatedAt DESC")
    fun getAllDrafts(): Flow<List<ComplaintDraftEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertDraft(draft: ComplaintDraftEntity)

    @Query("DELETE FROM complaint_drafts WHERE id = :id")
    suspend fun deleteDraft(id: Int)

    @Query("DELETE FROM complaint_drafts")
    suspend fun clearAll()
}

@Database(entities = [ComplaintDraftEntity::class], version = 1, exportSchema = false)
abstract class GramSevaDatabase : RoomDatabase() {
    abstract fun draftDao(): ComplaintDraftDao

    companion object {
        @Volatile
        private var INSTANCE: GramSevaDatabase? = null

        fun getInstance(context: Context): GramSevaDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    GramSevaDatabase::class.java,
                    "gramseva_local.db"
                ).build().also { INSTANCE = it }
            }
        }
    }
}
